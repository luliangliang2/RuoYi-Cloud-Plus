import React from 'react';
import Editor from '@monaco-editor/react';
import { Alert, Badge, Button, Card, Col, Descriptions, Divider, Empty, Input, Layout, List, Modal, Popconfirm, Progress, Row, Select, Space, Statistic, Switch, Table, Tag, Tooltip, Typography } from 'antd';
import { ApiOutlined, CheckCircleOutlined, ClusterOutlined, CloudServerOutlined, DatabaseOutlined, DeleteOutlined, EditOutlined, FileTextOutlined, HeartOutlined, PlusOutlined, ReloadOutlined, SaveOutlined, SettingOutlined, ThunderboltOutlined, BranchesOutlined } from '@ant-design/icons';
import OrchestrationCanvas from '../components/orchestration/OrchestrationCanvas';
import { ORCHESTRATION_CATEGORIES, SCRIPT_LANGUAGE_OPTIONS } from '../constants';
import { configureScriptEditor, defaultLanguageForEngine, shortTypeName, transportTarget } from '../utils';

const { Content } = Layout;
const { Text, Title } = Typography;

export default function ScriptsPage(props) {
  const {
   chooseScript,
    debugScript,
    deleteScript,
    loadScripts,
    newScript,
    saveScript,
    scriptAction,
    scriptDebugInput,
    scriptError,
    scriptForm,
    scriptMessage,
    scriptResult,
    scripts,
    selectedScript,
    setScriptDebugInput,
    setScriptError,
    setScriptForm,
    setScriptMessage
  } = props;
  return <Content className="content">
    <div className="page-heading"><div><Text className="eyebrow">SCRIPT ORCHESTRATION</Text><Title level={2}>脚本编排</Title><Text type="secondary">用脚本组合握手、认证、路由和消息处理 SPI</Text></div><Space><Button icon={<PlusOutlined />} onClick={newScript}>新建脚本</Button><Button icon={<ReloadOutlined />} onClick={loadScripts}>刷新</Button></Space></div>
    {scriptError && <Alert className="device-alert" type="error" showIcon message="脚本操作失败" description={scriptError} closable onClose={() => setScriptError('')} />}
    {scriptMessage && <Alert className="device-alert" type="success" showIcon message={scriptMessage} closable onClose={() => setScriptMessage('')} />}
    <Row gutter={[16, 16]} className="script-layout">
      <Col xs={24} lg={6}><Card title="脚本目录" bordered={false} className="script-list-card"><List dataSource={scripts.scripts || []} renderItem={item => <div className={`script-list-item ${selectedScript?.scriptId === item.scriptId ? 'active' : ''}`} onClick={() => chooseScript(item)}><div><Text strong>{item.name}</Text><Text type="secondary" ellipsis>{item.scriptId}</Text></div><Space><Tag>{item.engineId}</Tag><Badge status={item.enabled ? 'success' : 'default'} /></Space></div>} locale={{
            emptyText: '暂无脚本'
          }} /></Card></Col>
      <Col xs={24} lg={18}><Card bordered={false} className="script-editor-card">
        <div className="script-toolbar"><Space wrap><Input addonBefore="ID" value={scriptForm.scriptId} disabled={Boolean(selectedScript)} onChange={event => setScriptForm({
                ...scriptForm,
                scriptId: event.target.value
              })} /><Input addonBefore="名称" value={scriptForm.name} onChange={event => setScriptForm({
                ...scriptForm,
                name: event.target.value
              })} /><Select aria-label="执行引擎" value={scriptForm.engineId} onChange={value => setScriptForm({
                ...scriptForm,
                engineId: value,
                language: defaultLanguageForEngine(value)
              })} options={(scripts.engines || []).map(item => ({
                value: item.id,
                label: `${item.id} · ${(item.languages || []).join(', ')}`
              }))} /><Select aria-label="代码语言" value={scriptForm.language} onChange={value => setScriptForm({
                ...scriptForm,
                language: value
              })} options={SCRIPT_LANGUAGE_OPTIONS.map(item => ({
                value: item.value,
                label: item.label
              }))} /></Space></div>
        <div className="script-meta-row"><Input addonBefore="触发器" value={scriptForm.triggers} onChange={event => setScriptForm({
              ...scriptForm,
              triggers: event.target.value
            })} placeholder="HANDSHAKE, AUTHENTICATE, ROUTE, MESSAGE" /><Input addonBefore="权限" value={scriptForm.permissions} onChange={event => setScriptForm({
              ...scriptForm,
              permissions: event.target.value
            })} placeholder="device.read, route.bind" /><Input addonBefore="超时(ms)" type="number" value={scriptForm.timeoutMs} onChange={event => setScriptForm({
              ...scriptForm,
              timeoutMs: event.target.value
            })} /></div>
        <div className="script-editor-surface"><Editor height="420px" language={scriptForm.language === 'aviator' ? 'plaintext' : scriptForm.language} theme="vs-dark" value={scriptForm.source} onChange={value => setScriptForm({
              ...scriptForm,
              source: value || ''
            })} onMount={configureScriptEditor} options={{
              minimap: {
                enabled: false
              },
              fontSize: 14,
              wordWrap: 'on',
              automaticLayout: true,
              suggestOnTriggerCharacters: true
            }} /></div>
        <div className="script-actions"><Space wrap><Button type="primary" icon={<SaveOutlined />} onClick={saveScript}>保存草稿</Button><Button onClick={() => scriptAction('/validate')}>校验</Button><Button onClick={() => scriptAction('/publish')}>发布</Button><Button onClick={() => scriptAction('/enabled', {
                enabled: !selectedScript?.enabled
              })} disabled={!selectedScript}>{selectedScript?.enabled ? '停用' : '启用'}</Button><Popconfirm title="确认删除脚本？" onConfirm={deleteScript}><Button danger icon={<DeleteOutlined />} disabled={!selectedScript}>删除</Button></Popconfirm></Space></div>
        <Divider />
        <Row gutter={[16, 16]}><Col xs={24} lg={11}><Input.TextArea rows={7} value={scriptDebugInput} onChange={event => setScriptDebugInput(event.target.value)} placeholder="Dry-run 输入 JSON" /><Button className="script-debug-button" type="primary" icon={<ThunderboltOutlined />} disabled={!selectedScript} onClick={debugScript}>Dry-run 调试</Button></Col><Col xs={24} lg={13}>{scriptResult ? <pre className="script-result">{JSON.stringify(scriptResult, null, 2)}</pre> : <Empty description="执行结果将在这里显示" />}</Col></Row>
      </Card></Col>
    </Row>
  </Content>;
}
