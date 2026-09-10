import React from 'react';
import Editor from '@monaco-editor/react';
import { Alert, Badge, Button, Card, Col, Descriptions, Divider, Empty, Input, Layout, List, Modal, Popconfirm, Progress, Row, Select, Space, Statistic, Switch, Table, Tag, Tooltip, Typography } from 'antd';
import { ApiOutlined, CheckCircleOutlined, ClusterOutlined, CloudServerOutlined, DatabaseOutlined, DeleteOutlined, EditOutlined, FileTextOutlined, HeartOutlined, PlusOutlined, ReloadOutlined, SaveOutlined, SettingOutlined, ThunderboltOutlined, BranchesOutlined } from '@ant-design/icons';
import OrchestrationCanvas from '../components/orchestration/OrchestrationCanvas';
import { ORCHESTRATION_CATEGORIES, SCRIPT_LANGUAGE_OPTIONS } from '../constants';
import { configureScriptEditor, defaultLanguageForEngine, shortTypeName, transportTarget } from '../utils';

const { Content } = Layout;
const { Text, Title } = Typography;

export default function DashboardPage(props) {
  const {
   activeCount,
    activeDashboardSection,
    columns,
    components,
    dashboardRefs,
    dashboardSections,
    error,
    focusDashboardSection,
    healthyProviderCount,
    providerColumns,
    providers,
    runtime,
    setError,
    status,
    transport,
    updateDashboardSections,
    updatedAt
  } = props;
  return <Content className="content">
        <div className="page-heading"><div><Text className="eyebrow">MAGIC API IOT PLUGINS</Text><Title level={2}>Gateway Overview</Title><Text type="secondary">观察当前 Spring 容器中的 IoT 插件、连接能力与运行健康度</Text></div><Space wrap><Badge status={status.status === 'UP' ? 'success' : 'error'} text={status.status === 'UP' ? '网关在线' : '连接异常'} /><Text type="secondary">{updatedAt ? `更新于 ${updatedAt.toLocaleTimeString()}` : '等待数据'}</Text></Space></div>
        {error && <Alert type="warning" showIcon message="无法读取网关状态" description={error} closable onClose={() => setError('')} />}
        <Card className="dashboard-controls" bordered={false} size="small">
          <Space wrap>
            <Text strong>显示内容</Text>
            <Switch checked={dashboardSections.providers} onChange={checked => updateDashboardSections({
          ...dashboardSections,
          providers: checked
        })} />
            <Text type="secondary">Provider 健康</Text>
            <Switch checked={dashboardSections.components} onChange={checked => updateDashboardSections({
          ...dashboardSections,
          components: checked
        })} />
            <Text type="secondary">组件清单</Text>
            <Switch checked={dashboardSections.summary} onChange={checked => updateDashboardSections({
          ...dashboardSections,
          summary: checked
        })} />
            <Text type="secondary">运行摘要</Text>
          </Space>
        </Card>
        <Row gutter={[16, 16]} className="metrics">
          <Col xs={24} sm={12} lg={6}><Card bordered={false} className={`metric-link ${!dashboardSections.summary ? 'metric-disabled' : ''}`} onClick={() => focusDashboardSection('summary')}><Statistic title="网关状态" value={status.status === 'UP' ? 'ONLINE' : status.status} prefix={<CheckCircleOutlined />} valueStyle={{
            color: status.status === 'UP' ? '#16a34a' : '#dc2626'
          }} /><Text type="secondary">查看运行摘要</Text></Card></Col>
          <Col xs={24} sm={12} lg={6}><Card bordered={false} className={`metric-link ${!dashboardSections.components ? 'metric-disabled' : ''}`} onClick={() => focusDashboardSection('components')}><Statistic title="IoT 组件" value={components.length} prefix={<ThunderboltOutlined />} suffix="个" /><Text type="secondary">查看组件清单</Text></Card></Col>
          <Col xs={24} sm={12} lg={6}><Card bordered={false} className={`metric-link ${!dashboardSections.providers ? 'metric-disabled' : ''}`} onClick={() => focusDashboardSection('providers')}><Statistic title="Provider 健康" value={healthyProviderCount} prefix={<HeartOutlined />} suffix={` / ${providers.length}`} /><Progress percent={providers.length ? Math.round(healthyProviderCount / providers.length * 100) : 0} showInfo={false} strokeColor={healthyProviderCount === providers.length ? '#16a34a' : '#dc2626'} /><Text type="secondary">查看健康探测</Text></Card></Col>
          <Col xs={24} sm={12} lg={6}><Card bordered={false} className={`metric-link ${!dashboardSections.summary ? 'metric-disabled' : ''}`} onClick={() => focusDashboardSection('summary')}><Statistic title="TCP 活跃连接" value={transport?.activeConnections || 0} prefix={<DatabaseOutlined />} suffix="条" /><Text type="secondary">查看运行摘要</Text></Card></Col>
        </Row>
        {dashboardSections.providers && <Card ref={node => {
      dashboardRefs.current.providers = node;
    }} className={`provider-health dashboard-section ${activeDashboardSection === 'providers' ? 'dashboard-section-active' : ''}`} title={<Space><HeartOutlined />Provider 健康探测</Space>} extra={<Tag color={healthyProviderCount === providers.length ? 'green' : 'red'}>{healthyProviderCount} / {providers.length} UP</Tag>} bordered={false}>
          <Table rowKey={item => `${item.providerType}:${item.providerId}`} columns={providerColumns} dataSource={providers} pagination={false} locale={{
        emptyText: <Empty description="当前没有启用 Provider 探针" />
      }} scroll={{
        x: 840
      }} />
        </Card>}
        <Row gutter={[16, 16]}>
          {dashboardSections.components && <Col xs={24} lg={16}><Card ref={node => {
          dashboardRefs.current.components = node;
        }} className={`dashboard-section ${activeDashboardSection === 'components' ? 'dashboard-section-active' : ''}`} title={<Space><ApiOutlined />组件清单</Space>} extra={<Tag color="green">{activeCount} UP</Tag>} bordered={false}><Table rowKey="id" columns={columns} dataSource={components} pagination={{
            pageSize: 8
          }} locale={{
            emptyText: <Empty description="暂无组件探针数据" />
          }} scroll={{
            x: 680
          }} /></Card></Col>}
          {dashboardSections.summary && <Col xs={24} lg={dashboardSections.components ? 8 : 24}><div ref={node => {
          dashboardRefs.current.summary = node;
        }} className={`dashboard-section ${activeDashboardSection === 'summary' ? 'dashboard-section-active' : ''}`}><Card title={<Space><CloudServerOutlined />运行时摘要</Space>} bordered={false}><div className="summary-list"><div><span>设备注册</span><b>{status.deviceRegistry}</b></div><div><span>会话仓库</span><b>{status.sessionRepository}</b></div><div><span>消息总线</span><b>{status.messageBus}</b></div><div><span>协议</span><b>{runtime.protocol?.protocolIds?.join(', ') || '-'}</b></div><div><span>TCP 监听</span><b>{transportTarget(transport) || '-'}</b></div><div><span>接收/发布</span><b>{runtime.protocol?.receivedFrames || 0} / {runtime.protocol?.publishedMessages || 0}</b></div><div><span>流量</span><b>{transport?.receivedBytes || 0} B in / {transport?.sentBytes || 0} B out</b></div><div><span>健康入口</span><Tag color="blue">Actuator</Tag></div></div></Card><Card className="hint-card" bordered={false}><Text type="secondary">Provider 探针结果缓存 10 秒，与 Actuator 共享。Raw TCP 使用换行符分帧，当前连接身份为临时 channel ID。</Text></Card></div></Col>}
        </Row>
      </Content>;
}
