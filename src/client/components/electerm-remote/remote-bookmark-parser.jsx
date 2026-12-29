import { useState } from 'react'
import { Button, Form, Input, Space } from 'antd'
import { parseRemoteBookmarkLink } from './lan.js'
import message from '../common/message'

const e = window.translate
const FormItem = Form.Item

/**
 * Render the quick connect parse box on the Electerm Remote bookmark form.
 * Fills host, port and password from an electerm-remote:// link.
 *
 * @author xiaogui
 * @since 2026-12-29 11:07:58
 * @param {object} props - component props
 * @param {object} props.form - Ant Design form instance
 * @returns {JSX.Element} parse box
 */
export default function RemoteBookmarkParser ({ form }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState('')

  function parse () {
    const fields = parseRemoteBookmarkLink(value)
    if (!fields) {
      setError(e('remoteQuickConnectInvalid'))
      return
    }
    form.setFieldsValue(fields)
    form.setFields(Object.keys(fields).map(name => ({ name, errors: [] })))
    setValue('')
    setError('')
    message.success(e('remoteQuickConnectFilled'), 2)
  }

  return (
    <FormItem
      label={e('quickConnect')}
      help={error}
      validateStatus={error ? 'error' : undefined}
    >
      <Space.Compact block>
        <Input
          aria-label={e('quickConnect')} autoComplete='off'
          placeholder={e('remoteQuickConnectPlaceholder')}
          value={value}
          onChange={ev => { setValue(ev.target.value); setError('') }}
          onPressEnter={parse}
        />
        <Button type='primary' onClick={parse}>{e('remoteQuickConnectParse')}</Button>
      </Space.Compact>
    </FormItem>
  )
}
