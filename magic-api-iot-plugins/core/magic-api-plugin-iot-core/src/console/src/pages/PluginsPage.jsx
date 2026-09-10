import React from 'react';
import Editor from '@monaco-editor/react';
import { Alert, Badge, Button, Card, Col, Descriptions, Divider, Empty, Input, Layout, List, Modal, Popconfirm, Progress, Row, Select, Space, Statistic, Switch, Table, Tag, Tooltip, Typography } from 'antd';
import { ApiOutlined, CheckCircleOutlined, ClusterOutlined, CloudServerOutlined, DatabaseOutlined, DeleteOutlined, EditOutlined, FileTextOutlined, HeartOutlined, PlusOutlined, ReloadOutlined, SaveOutlined, SettingOutlined, ThunderboltOutlined, BranchesOutlined } from '@ant-design/icons';
import OrchestrationCanvas from '../components/orchestration/OrchestrationCanvas';
import { ORCHESTRATION_CATEGORIES, SCRIPT_LANGUAGE_OPTIONS } from '../constants';
import { configureScriptEditor, defaultLanguageForEngine, shortTypeName, transportTarget } from '../utils';

const { Content } = Layout;
const { Text, Title } = Typography;

export default function PluginsPage(props) {
  const {
   activeSpiSection,
    debugHandshake,
    debugRequest,
    debugResult,
    debugging,
    disableExternalPlugin,
    enableExternalPlugin,
    external,
    focusSpiSection,
    loadSpi,
    pluginValidation,
    promptEnableExternalPlugin,
    reloadExternalPlugin,
    rescanExternalPlugins,
    rollbackExternalPlugin,
    setDebugRequest,
    setDebugResult,
    setPluginValidation,
    spi,
    spiRefs,
    spiSections,
    updateSpiSections,
    upgradeExternalPlugin,
    validateExternalPlugin
  } = props;
  const spiColumns = [{
    title: '服务类型',
    dataIndex: 'serviceType',
    key: 'serviceType',
    width: 220,
    render: value => <Tooltip title={value}><span className="spi-type-label">{shortTypeName(value)}</span></Tooltip>
  }, {
    title: 'Service ID',
    dataIndex: 'serviceId',
    key: 'serviceId',
    render: value => <Text strong>{value}</Text>
  }, {
    title: '插件',
    dataIndex: 'pluginId',
    key: 'pluginId'
  }, {
    title: '来源',
    dataIndex: 'source',
    key: 'source',
    ellipsis: true
  }, {
    title: '调用',
    key: 'calls',
    render: (_, item) => `${item.successes || 0} / ${item.invocations || 0}`
  }, {
    title: '错误',
    dataIndex: 'lastError',
    key: 'lastError',
    ellipsis: true
  }];
  const externalPluginColumns = [{
    title: '插件',
    dataIndex: 'pluginId',
    key: 'pluginId',
    render: value => <Text strong>{value}</Text>
  }, {
    title: '版本',
    dataIndex: 'version',
    key: 'version'
  }, {
    title: '状态',
    dataIndex: 'state',
    key: 'state',
    render: value => <Badge status={value === 'RUNNING' ? 'success' : value === 'DEGRADED' ? 'warning' : 'error'} text={value} />
  }, {
    title: 'SPI 服务',
    dataIndex: 'services',
    key: 'services',
    render: value => value?.length || 0
  }, {
    title: 'JAR',
    dataIndex: 'jar',
    key: 'jar',
    ellipsis: true
  }, {
    title: '操作',
    key: 'actions',
    width: 280,
    render: (_, item) => <Space wrap>
      <Popconfirm title="确认禁用此插件？" onConfirm={() => disableExternalPlugin(item.pluginId)}><Button size="small" danger icon={<DeleteOutlined />}>禁用</Button></Popconfirm>
      <Button size="small" icon={<ReloadOutlined />} onClick={() => reloadExternalPlugin(item.pluginId)} disabled={item.state === 'STOPPING'}>重载</Button>
      <Button size="small" icon={<SaveOutlined />} onClick={() => upgradeExternalPlugin(item.pluginId)}>升级</Button>
      <Popconfirm title="使用上一版本回滚？" onConfirm={() => rollbackExternalPlugin(item.pluginId)}><Button size="small">回滚</Button></Popconfirm>
    </Space>
  }];
  return <Content className="content">
    <div className="page-heading"><div><Text className="eyebrow">PLUGIN RUNTIME</Text><Title level={2}>SPI 与外部插件</Title><Text type="secondary">查看插件发现、ServiceLoader 注册、调用统计与加载错误</Text></div><Space wrap><Button icon={<CheckCircleOutlined />} onClick={validateExternalPlugin}>验证 JAR</Button><Button icon={<PlusOutlined />} onClick={promptEnableExternalPlugin}>启用插件</Button><Button icon={<ReloadOutlined />} onClick={rescanExternalPlugins}>扫描并更新</Button><Button icon={<ReloadOutlined />} onClick={loadSpi}>刷新状态</Button></Space></div>
    <Card className="dashboard-controls" bordered={false} size="small">
      <Space wrap>
        <Text strong>显示内容</Text>
        <Switch checked={spiSections.services} onChange={checked => updateSpiSections({
          ...spiSections,
          services: checked
        })} /><Text type="secondary">SPI 服务</Text>
        <Switch checked={spiSections.providers} onChange={checked => updateSpiSections({
          ...spiSections,
          providers: checked
        })} /><Text type="secondary">握手认证</Text>
        <Switch checked={spiSections.external} onChange={checked => updateSpiSections({
          ...spiSections,
          external: checked
        })} /><Text type="secondary">外部插件</Text>
        <Switch checked={spiSections.debug} onChange={checked => updateSpiSections({
          ...spiSections,
          debug: checked
        })} /><Text type="secondary">调试验证</Text>
      </Space>
    </Card>
    <Row gutter={[16, 16]} className="metrics">
      <Col xs={24} sm={8}><Card bordered={false} className={`metric-link ${!spiSections.services ? 'metric-disabled' : ''}`} onClick={() => focusSpiSection('services')}><Statistic title="已注册 SPI 服务" value={spi.services?.length || 0} prefix={<ApiOutlined />} /><Text type="secondary">查看服务注册表</Text></Card></Col>
      <Col xs={24} sm={8}><Card bordered={false} className={`metric-link ${!spiSections.providers ? 'metric-disabled' : ''}`} onClick={() => focusSpiSection('providers')}><Statistic title="握手 Provider" value={spi.handshakeProviders?.length || 0} prefix={<SettingOutlined />} /><Text type="secondary">查看握手与认证</Text></Card></Col>
      <Col xs={24} sm={8}><Card bordered={false} className={`metric-link ${!spiSections.external ? 'metric-disabled' : ''}`} onClick={() => focusSpiSection('external')}><Statistic title="外部插件" value={external.plugins?.length || 0} prefix={<CloudServerOutlined />} /><Text type="secondary">查看插件状态</Text></Card></Col>
    </Row>
    {Object.keys(external.errors || {}).length > 0 && <Alert type="error" showIcon message="外部插件发现错误" description={Object.entries(external.errors).map(([jar, reason]) => <Space key={jar} direction="vertical"><Text>{jar}: {reason}</Text><Button size="small" icon={<PlusOutlined />} onClick={() => enableExternalPlugin(jar)}>尝试启用</Button></Space>)} />}
    {pluginValidation && <Alert className="plugin-validation" type={pluginValidation.dependenciesSatisfied && !pluginValidation.duplicatePluginId ? 'success' : 'warning'} showIcon message={`${pluginValidation.pluginId} JAR 验证${pluginValidation.dependenciesSatisfied && !pluginValidation.duplicatePluginId ? '通过' : '需处理'}`} description={<Space direction="vertical"><Text>版本：{pluginValidation.version}，SPI 服务：{pluginValidation.services?.length || 0} 个</Text>{pluginValidation.missingDependencies?.length > 0 && <Text type="danger">缺少依赖：{pluginValidation.missingDependencies.join(', ')}</Text>}{pluginValidation.duplicatePluginId && <Text type="danger">插件 ID 已存在</Text>}</Space>} closable onClose={() => setPluginValidation(null)} />}
    <div className="spi-sections">
      {spiSections.services && <Card ref={node => {
        spiRefs.current.services = node;
      }} className={`dashboard-section ${activeSpiSection === 'services' ? 'dashboard-section-active' : ''}`} title="SPI 服务注册表" bordered={false}><Table rowKey={item => `${item.serviceType}:${item.serviceId}`} columns={spiColumns} dataSource={spi.services || []} pagination={false} locale={{
          emptyText: <Empty description="暂无 SPI 服务" />
        }} scroll={{
          x: 900
        }} /></Card>}
      {spiSections.providers && <Card ref={node => {
        spiRefs.current.providers = node;
      }} className={`dashboard-section ${activeSpiSection === 'providers' ? 'dashboard-section-active' : ''}`} title="握手与认证 Provider" bordered={false}>
        <Descriptions size="small" column={{
          xs: 1,
          sm: 2
        }} items={[{
          key: 'handshake',
          label: 'Handshake',
          children: (spi.handshakeProviders || []).map(item => `${item.id} [${(item.protocols || []).join(', ')}]`).join('; ') || '-'
        }, {
          key: 'auth',
          label: 'Authenticator',
          children: (spi.authenticators || []).map(item => item.id).join(', ') || '-'
        }]} />
      </Card>}
      {spiSections.external && <Card ref={node => {
        spiRefs.current.external = node;
      }} className={`dashboard-section ${activeSpiSection === 'external' ? 'dashboard-section-active' : ''}`} title="外部插件" bordered={false} extra={<Tag color={external.enabled ? 'green' : 'default'}>{external.enabled ? '已启用' : '未启用'}</Tag>}>
        <Table rowKey="pluginId" columns={externalPluginColumns} dataSource={external.plugins || []} pagination={false} locale={{
          emptyText: <Empty description="暂无外部插件" />
        }} scroll={{
          x: 900
        }} />
      </Card>}
      {spiSections.debug && <Card ref={node => {
        spiRefs.current.debug = node;
      }} className={`dashboard-section ${activeSpiSection === 'debug' ? 'dashboard-section-active' : ''}`} title="握手 SPI 调试验证" bordered={false}>
        <Row gutter={[12, 12]}>
          {['protocolId', 'transportId', 'remoteAddress', 'handshakeProviderId', 'encoding'].map(key => <Col xs={24} sm={12} lg={key === 'handshakeProviderId' ? 8 : 4} key={key}><Input addonBefore={key} value={debugRequest[key]} onChange={event => setDebugRequest({
              ...debugRequest,
              [key]: event.target.value
            })} /></Col>)}
          <Col xs={24}><Input.TextArea rows={3} addonBefore="payload" value={debugRequest.payload} onChange={event => setDebugRequest({
              ...debugRequest,
              payload: event.target.value
            })} /></Col>
          <Col xs={24}><Space><Button type="primary" icon={<ThunderboltOutlined />} loading={debugging} onClick={debugHandshake}>执行握手验证</Button>{debugResult && <Button onClick={() => setDebugResult(null)}>清除结果</Button>}</Space></Col>
          {debugResult && <Col xs={24}><pre className="spi-debug-result">{JSON.stringify(debugResult, null, 2)}</pre></Col>}
        </Row>
      </Card>}
    </div>
  </Content>;
}
