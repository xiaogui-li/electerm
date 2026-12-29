import { useEffect, useState } from 'react'
import { auto } from 'manate/react'
import { AutoComplete, Badge, Button, Input, InputNumber, Radio, Select, Space, Switch } from 'antd'
import { CopyOutlined, PlayCircleOutlined, ReloadOutlined, StopOutlined } from '@ant-design/icons'
import { copy } from '../../common/clipboard'
import { maskIPv4 } from '../../common/is-ip.js'
import { electermRemoteWikiLink, terminalRemoteLabel } from '../../common/constants'
import HelpIcon from '../common/help-icon'
import message from '../common/message'
import { SettingsHeader, SettingsSection } from '../setting-panel/settings-layout'
import ActiveSessions from './active-sessions'
import RemoteQuickConnect from './remote-quick-connect'
import { savePreferences, setPassword, startHost, stopHost } from './host'
import { isLanAddress } from './lan.js'
import { frameRates, normalizeQuality } from './quality.js'
import { characterRange, hostActionLabel, hostStatusLabel, passwordLabel } from './labels'
import './remote.styl'

const e = window.translate
const minPasswordLength = 12
const maxPasswordLength = 256

function TemporaryPassword ({ endpoint }) {
  const [current, setCurrent] = useState(null)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)
  useEffect(() => {
    let disposed = false
    let timer
    async function load (rotate) {
      setCurrent(null)
      try {
        const value = await window.pre.runGlobalAsync('remoteDesktop', 'temporaryPassword', null, rotate)
        if (disposed) return
        setCurrent(value)
        setError('')
        timer = setTimeout(() => load(false), Math.max(0, value.expiresAt - Date.now()))
      } catch (err) {
        if (!disposed) {
          setCurrent(null)
          setError(err.message)
        }
      }
    }
    load(refresh > 0)
    return () => {
      disposed = true
      clearTimeout(timer)
    }
  }, [refresh])

  const label = passwordLabel('temporary')
  const copyLabel = `${e('copy')} · ${label}`
  const refreshLabel = `${e('refresh')} · ${label}`
  return (
    <>
      <label htmlFor='remote-temporary-password'><strong>{label}</strong></label>
      <Space.Compact className='remote-password'>
        <Input
          id='remote-temporary-password' readOnly autoComplete='off'
          value={current?.password || ''} onFocus={ev => ev.target.select()}
        />
        <Button
          icon={<CopyOutlined />} title={copyLabel} aria-label={copyLabel}
          disabled={!current} onClick={() => copy(current.password)}
        />
        <Button
          icon={<ReloadOutlined />} title={refreshLabel} aria-label={refreshLabel}
          onClick={() => setRefresh(n => n + 1)}
        />
      </Space.Compact>
      {error && <span role='alert' className='settings-error'>{error}</span>}
      {endpoint && current && <RemoteQuickConnect {...endpoint} password={current.password} kind='temporary' />}
    </>
  )
}

/**
 * Render Electerm Remote host settings with all local IPv4 interfaces listed
 * and a manually editable address field. Binding is validated by the main
 * process against the actual local interfaces.
 *
 * @author xiaogui
 * @since 2026-12-29 12:20:31
 */
export default auto(function RemoteSettings () {
  const { preferences, step, error, passwordMode, savingPassword } = window.store.remoteHost
  const hasPassword = passwordMode !== 'temporary'
  const [password, setDraft] = useState('')
  const [savedStaticPassword, setSavedStaticPassword] = useState('')
  const [addresses, setAddresses] = useState(null)
  const [addressError, setAddressError] = useState('')
  const [draftHost, setDraftHost] = useState()
  const [draftPort, setDraftPort] = useState()
  const [refresh, setRefresh] = useState(0)
  const idle = step === 'idle' || step === 'error'
  const connected = step === 'connected'
  const host = draftHost !== undefined ? draftHost : (preferences?.host || addresses?.[0] || '')
  const { hideIP } = window.store.config
  const displayHost = hideIP ? maskIPv4(host) : host
  const port = draftPort === undefined ? preferences?.port : draftPort
  const validPort = Number.isInteger(port) && port > 0 && port <= 65535
  const valid = isLanAddress(host) && validPort
  const hidden = connected || step === 'connecting'
  const endpoint = valid && !savingPassword && { host, port, displayHost }
  const passwordValid = !password.trim() ||
    (password.trim().length >= minPasswordLength && password.length <= maxPasswordLength)
  const staticLinkPassword = password.trim() ? password : savedStaticPassword
  const autoLabel = e('remoteListenOnStart')
  const staticLabel = passwordLabel('static')
  const hostLabel = `${e('host')} (IPv4)`
  const quality = normalizeQuality(preferences)

  useEffect(() => {
    let disposed = false
    window.pre.runGlobalAsync('remoteDesktop', 'addresses').then(list => {
      if (disposed) return
      setAddresses(list)
      setAddressError('')
    }).catch(err => {
      if (!disposed) setAddressError(err.message)
    })
    return () => { disposed = true }
  }, [refresh])

  function save (change) {
    // The port may have been edited while the old interface was unavailable.
    savePreferences({
      ...preferences,
      ...quality,
      host,
      port: validPort ? port : preferences.port,
      ...change
    })
  }

  async function changePassword (value) {
    if (await setPassword(value, passwordMode === 'both')) {
      setSavedStaticPassword(value === null ? '' : value)
      setDraft('')
    }
  }

  async function start () {
    if (!passwordValid) {
      message.error(e('remotePasswordLength'))
      return
    }
    if (password.trim() && !await changePassword(password)) return
    save()
    startHost()
  }

  const missing = draftHost === undefined && host && addresses && !addresses.includes(host)
  const diagnostic = addressError || (missing ? e('remoteLanUnavailable') : error)
  return (
    <div className='preferences remote-settings'>
      <SettingsHeader title={terminalRemoteLabel} action={<HelpIcon link={electermRemoteWikiLink} />} />
      <SettingsSection>
        <div className='preferences-row'>
          <div role='status'>
            <Badge status={step === 'error' ? 'error' : connected ? 'success' : idle ? 'default' : 'processing'} />
            <strong>{hostStatusLabel(step)}</strong>
          </div>
          {idle
            ? <Button type='primary' icon={<PlayCircleOutlined />} disabled={!preferences || !valid || savingPassword} onClick={start}>{hostActionLabel('start', 'sharing')}</Button>
            : <Button danger icon={<StopOutlined />} onClick={stopHost}>{hostActionLabel('stop', connected ? 'sharing' : 'listening')}</Button>}
        </div>
        {!idle && (
          <div className='preferences-row'>
            <strong className='remote-code'>{displayHost}:{port}</strong>
          </div>
        )}
        {(error || addressError || (idle && missing)) && (
          <div role='alert' className='preferences-row settings-error'>
            {hideIP ? maskIPv4(diagnostic) : diagnostic}
          </div>
        )}
      </SettingsSection>
      <ActiveSessions />
      {preferences && !hidden && (
        <SettingsSection title={e('password')}>
          <div className='preferences-row stacked'>
            {hasPassword && (
              <Radio.Group
                aria-label={e('auth')} value={passwordMode}
                disabled={!idle || savingPassword}
                onChange={ev => setPassword(undefined, ev.target.value === 'both')}
              >
                <Radio value='static'>{staticLabel}</Radio>
                <Radio value='both'>{staticLabel} + {passwordLabel('temporary')}</Radio>
              </Radio.Group>
            )}
            {passwordMode !== 'static' && <TemporaryPassword endpoint={endpoint} />}
          </div>
          {idle && (
            <div className='preferences-row stacked'>
              <label htmlFor='remote-static-password'>{staticLabel}</label>
              <Space wrap>
                <Input.Password
                  id='remote-static-password' className='remote-password' autoComplete='new-password'
                  placeholder={characterRange(minPasswordLength, maxPasswordLength)}
                  disabled={savingPassword} maxLength={maxPasswordLength} value={password}
                  onChange={ev => setDraft(ev.target.value)}
                />
                <Button
                  disabled={savingPassword || !password.trim()}
                  onClick={() => changePassword(password)}
                >
                  {e(hasPassword ? 'update' : 'savePassword')}
                </Button>
                {hasPassword && (
                  <Button danger aria-label={`${e('del')} · ${staticLabel}`} disabled={savingPassword} onClick={() => changePassword(null)}>
                    {e('del')}
                  </Button>
                )}
              </Space>
              {!passwordValid && <span role='alert' className='settings-error'>{e('remotePasswordLength')}</span>}
              {endpoint && staticLinkPassword && (
                <RemoteQuickConnect {...endpoint} password={staticLinkPassword} />
              )}
            </div>
          )}
        </SettingsSection>
      )}
      <SettingsSection title='LAN'>
        <div className='preferences-row'>
          <label className='preferences-label' htmlFor='remote-address'>{hostLabel}</label>
          <div className='preferences-control remote-address'>
            <Space.Compact block>
              <AutoComplete
                id='remote-address' aria-label={hostLabel} value={host}
                disabled={!idle || !preferences}
                title={displayHost}
                options={(addresses || []).map(value => ({ value }))}
                onChange={value => setDraftHost(value)}
                onSelect={value => { setDraftHost(value); save({ host: value }) }}
                onBlur={() => {
                  if (isLanAddress(host) && host !== preferences?.host) save({ host })
                }}
              />
              <Button
                aria-label={e('refresh')} icon={<ReloadOutlined />} disabled={!idle}
                onClick={() => setRefresh(n => n + 1)}
              />
            </Space.Compact>
          </div>
        </div>
        <div className='preferences-row'>
          <label className='preferences-label' htmlFor='remote-port'>{e('port')}</label>
          <div className='preferences-control'>
            <InputNumber
              id='remote-port' min={1} max={65535} precision={0}
              disabled={!idle || !preferences} value={port} onChange={setDraftPort}
              onBlur={() => { if (host && validPort && port !== preferences.port) save() }}
            />
          </div>
        </div>
        <div className='preferences-row'>
          <label className='preferences-label' htmlFor='remote-startup'>{autoLabel}</label>
          <div className='preferences-control'>
            <Switch
              id='remote-startup' aria-label={autoLabel} checked={!!preferences?.autoStart}
              disabled={!preferences || (!valid && !preferences.autoStart)}
              onChange={autoStart => save({ autoStart })}
            />
          </div>
        </div>
      </SettingsSection>
      <SettingsSection title={e('remoteQuality')}>
        <div className='preferences-row'>
          <label className='preferences-label' htmlFor='remote-resolution'>{e('remoteResolution')}</label>
          <div className='preferences-control'>
            <Select
              id='remote-resolution' aria-label={e('remoteResolution')}
              disabled={!idle || !preferences} value={quality.resolution}
              options={[
                { value: 'auto', label: e('auto') },
                { value: '1080p', label: '1920 × 1080' },
                { value: '720p', label: '1280 × 720' },
                { value: '540p', label: '960 × 540' }
              ]}
              onChange={resolution => save({ resolution })}
            />
          </div>
        </div>
        <div className='preferences-row'>
          <label className='preferences-label' htmlFor='remote-frame-rate'>{e('remoteFrameRate')}</label>
          <div className='preferences-control'>
            <Select
              id='remote-frame-rate' aria-label={e('remoteFrameRate')}
              disabled={!idle || !preferences} value={quality.frameRate}
              options={frameRates.map(value => ({ value, label: `${value} fps` }))}
              onChange={frameRate => save({ frameRate })}
            />
          </div>
        </div>
        <div className='preferences-row'>
          <span className='settings-hint'>{e('remoteQualityHint')}</span>
        </div>
      </SettingsSection>
    </div>
  )
})
