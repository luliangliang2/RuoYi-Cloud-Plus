import React from 'react';
import Editor from '@monaco-editor/react';
import { Alert, Badge, Button, Card, Col, Descriptions, Divider, Empty, Input, Layout, List, Modal, Popconfirm, Progress, Row, Select, Space, Statistic, Switch, Table, Tag, Tooltip, Typography } from 'antd';
import { ApiOutlined, CheckCircleOutlined, ClusterOutlined, CloudServerOutlined, DatabaseOutlined, DeleteOutlined, EditOutlined, FileTextOutlined, HeartOutlined, PlusOutlined, ReloadOutlined, SaveOutlined, SettingOutlined, ThunderboltOutlined, BranchesOutlined } from '@ant-design/icons';
import OrchestrationCanvas from '../components/orchestration/OrchestrationCanvas';
import { ORCHESTRATION_CATEGORIES, SCRIPT_LANGUAGE_OPTIONS } from '../constants';
import { configureScriptEditor, defaultLanguageForEngine, shortTypeName, transportTarget } from '../utils';

const { Content } = Layout;
const { Text, Title } = Typography;

export default function ConfigurationPage(props) {
  const {
   configuration,
    configurationError,
    configurationMeta,
    configurationNotice,
    deleteConfiguration,
    editingKey,
    editingValue,
    loadConfiguration,
    memory,
    newKey,
    newValue,
    saveConfiguration,
    setConfigurationError,
    setConfigurationNotice,
    setEditingKey,
    setEditingValue,
    setNewKey,
    setNewValue
  } = props;
  const configColumns = [{
    title: '配置键',
    dataIndex: 'key',
    key: 'key',
    width: 280,
    render: value => <Text strong>{value}</Text>
  }, {
    title: '值',
    dataIndex: 'value',
    key: 'value',
    render: (value, item) => editingKey === item.key ? <Input.TextArea autoSize={{
      minRows: 1,
      maxRows: 5
    }} value={editingValue} onChange={event => setEditingValue(event.target.value)} /> : <Text className="config-value">{value}</Text>
  }, {
    title: 'Revision',
    dataIndex: 'revision',
    key: 'revision',
    width: 125,
    render: value => <Tag>{value}</Tag>
  }, {
    title: '操作',
    key: 'actions',
    width: 155,
    render: (_, item) => editingKey === item.key ? <Space><Button size="small" type="primary" icon={<SaveOutlined />} onClick={() => saveConfiguration(item.key, editingValue, item.revision)}>保存</Button><Button size="small" onClick={() => setEditingKey(null)}>取消</Button></Space> : <Space><Button size="small" icon={<EditOutlined />} onClick={() => {
        setEditingKey(item.key);
        setEditingValue(item.value);
      }}>编辑</Button><Popconfirm title="确认删除此配置？" onConfirm={() => deleteConfiguration(item)}><Button size="small" danger icon={<DeleteOutlined />}>删除</Button></Popconfirm></Space>
  }];
  const configurationMetaItems = configurationMeta.provider === 'nacos' ? [{
    key: 'serverAddr',
    label: '服务地址'
  }, {
    key: 'namespace',
    label: 'Namespace'
  }, {
    key: 'dataId',
    label: 'Data ID'
  }, {
    key: 'group',
    label: 'Group'
  }] : configurationMeta.provider === 'zookeeper' ? [{
    key: 'connectString',
    label: '连接串'
  }, {
    key: 'rootPath',
    label: 'Root Path'
  }] : [{
    key: 'endpoints',
    label: 'Endpoints'
  }, {
    key: 'rootPrefix',
    label: 'Root Prefix'
  }];
  return <Content className="content">
    <div className="page-heading"><div><Text className="eyebrow">CONFIGURATION CENTER</Text><Title level={2}>配置管理</Title><Text type="secondary">通过当前激活的 {configurationMeta.provider} 配置中心管理网关运行配置</Text></div><Space><Badge status="processing" text={`${configurationMeta.provider} ACTIVE`} /><Button icon={<ReloadOutlined />} onClick={loadConfiguration}>刷新</Button></Space></div>
    {configurationError && <Alert type="error" showIcon message="配置操作失败" description={configurationError} closable onClose={() => setConfigurationError('')} />}
    {configurationNotice && <Alert className="config-notice" type="success" showIcon message={configurationNotice} closable onClose={() => setConfigurationNotice('')} />}
    <Card className="configuration-meta" title={<Space><SettingOutlined />当前配置中心</Space>} bordered={false}>
      <Descriptions size="small" column={{
        xs: 1,
        sm: 2,
        lg: 4
      }} items={configurationMetaItems.map(item => ({
        key: item.key,
        label: item.label,
        children: Array.isArray(configurationMeta.details?.[item.key]) ? configurationMeta.details[item.key].join(', ') : configurationMeta.details?.[item.key] || '-'
      }))} />
    </Card>
    <Row gutter={[16, 16]} className="configuration-layout">
      <Col xs={24} lg={16}><Card title={<Space><FileTextOutlined />配置条目</Space>} extra={<Tag color="blue">{configuration.length} 条</Tag>} bordered={false}>
        <Table rowKey="key" columns={configColumns} dataSource={configuration} pagination={{
            pageSize: 10
          }} locale={{
            emptyText: <Empty description="当前配置中心没有配置条目" />
          }} scroll={{
            x: 760
          }} />
      </Card></Col>
      <Col xs={24} lg={8}><Card title={<Space><PlusOutlined />新增配置</Space>} bordered={false}>
        <Input className="config-input" prefix="Key" placeholder="例如 providers/kafka" value={newKey} onChange={event => setNewKey(event.target.value)} />
        <Input.TextArea className="config-input" rows={7} placeholder="配置值，支持 JSON 或普通文本" value={newValue} onChange={event => setNewValue(event.target.value)} />
        <Button type="primary" block icon={<SaveOutlined />} disabled={!newKey.trim()} onClick={async () => {
            await saveConfiguration(newKey.trim(), newValue, null);
            setNewKey('');
            setNewValue('');
          }}>写入配置中心</Button>
        <div className="configuration-sync-note"><Tag color="green">同步</Tag><Text type="secondary">写入共享配置中心后，其他节点通过 watch 更新本地内存镜像。</Text></div>
      </Card><Card className="memory-card" title="本节点内存镜像" bordered={false}><div className="summary-list"><div><span>镜像条目</span><b>{memory.values?.length || 0}</b></div><div><span>解析器</span><b>{Object.keys(memory.parsed || {}).join(', ') || '-'}</b></div><div><span>解析错误</span><b>{Object.keys(memory.parserErrors || {}).length}</b></div></div></Card></Col>
    </Row>
  </Content>;
}
