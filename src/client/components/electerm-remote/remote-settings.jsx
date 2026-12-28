import { useEffect, useState } from 'react'
import { auto } from 'manate/react'
import { AutoComplete, Badge, Button, Input, InputNumber, Radio, Space, Switch } from 'antd'
import { CopyOutlined, PlayCircleOutlined, ReloadOutlined, StopOutlined } from '@ant-design/icons'
import { copy } from '../../common/clipboard'
import { maskIPv4 } from '../../common/is-ip.js'
import { electermRemoteWikiLink, terminalRemoteLabel } from '../../common/constants'
import HelpIcon from '../common/help-icon'
import { SettingsHeader, SettingsSection } from '../setting-panel/settings-layout'
import ActiveSessions from './active-sessions'
import RemoteQuickConnect from './remote-quick-connect'
import { savePreferences, setPassword, startHost, stopHost } from './host'
import { isLanAddress } from './lan.js'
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
      {endpoint && current && <RemoteQuickConnect {...endpoint} temporary={current.password} />}
    </>
  )
}

/**
 * Render Electerm Remote host settings with all local IPv4 interfaces listed
 * and a manually editable address field. Binding is validated by the main
 * process against the actual local interfaces.
 *
 * @author xiaogui
 * @since 2026-12-28 16:50:50
 */
export default auto(function RemoteSettings () {
  const { preferences, step, error, passwordMode, savingPassword } = window.store.remoteHost
  const hasPassword = passwordMode !== 'temporary'
  const [password, setDraft] = useState('')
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
  const autoLabel = e('remoteListenOnStart')
  const staticLabel = passwordLabel('static')
  const hostLabel = `${e('host')} (IPv4)`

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
    savePreferences({ ...preferences, host, port: validPort ? port : preferences.port, ...change })
  }

  async function changePassword (value) {
    if (await setPassword(value, passwordMode === 'both')) {
      setDraft('')
    }
  }

  function start () {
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
            ? <Button type='primary' icon={<PlayCircleOutlined />} disabled={!preferences || !valid || savingPassword || !!password} onClick={start}>{hostActionLabel('start', 'sharing')}</Button>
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
                  disabled={savingPassword || password.trim().length < minPasswordLength}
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
    </div>
  )
})
