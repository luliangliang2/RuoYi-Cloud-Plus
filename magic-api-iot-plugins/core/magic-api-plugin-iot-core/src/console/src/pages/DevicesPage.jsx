import React from 'react';
import Editor from '@monaco-editor/react';
import { Alert, Badge, Button, Card, Col, Descriptions, Divider, Empty, Input, Layout, List, Modal, Popconfirm, Progress, Row, Select, Space, Statistic, Switch, Table, Tag, Tooltip, Typography } from 'antd';
import { ApiOutlined, CheckCircleOutlined, ClusterOutlined, CloudServerOutlined, DatabaseOutlined, DeleteOutlined, EditOutlined, FileTextOutlined, HeartOutlined, PlusOutlined, ReloadOutlined, SaveOutlined, SettingOutlined, ThunderboltOutlined, BranchesOutlined } from '@ant-design/icons';
import OrchestrationCanvas from '../components/orchestration/OrchestrationCanvas';
import { ORCHESTRATION_CATEGORIES, SCRIPT_LANGUAGE_OPTIONS } from '../constants';
import { configureScriptEditor, defaultLanguageForEngine, shortTypeName, transportTarget } from '../utils';

const { Content } = Layout;
const { Text, Title } = Typography;

export default function DevicesPage(props) {
  const {
   changeDeviceStatus,
    credentialDevice,
    credentialForm,
    credentialTypes,
    deleteCredential,
    deleteDevice,
    deviceError,
    deviceFilters,
    deviceForm,
    deviceModalOpen,
    deviceNotice,
    devicePage,
    editDevice,
    editingDevice,
    generatedCredential,
    loadDevices,
    openCredentials,
    openNewDevice,
    registerDevice,
    saveCredential,
    setCredentialDevice,
    setCredentialForm,
    setDeviceError,
    setDeviceFilters,
    setDeviceForm,
    setDeviceModalOpen,
    setDeviceNotice,
    setEditingDevice,
    setGeneratedCredential,
    verifyCredential
  } = props;
  const deviceColumns = [{
    title: '设备',
    key: 'identity',
    render: (_, item) => <div><Text strong>{item.identity.deviceId}</Text><div><Text type="secondary">{item.identity.productId}</Text></div></div>
  }, {
    title: '协议',
    dataIndex: 'protocolId',
    key: 'protocolId',
    render: value => <Tag color="blue">{value}</Tag>
  }, {
    title: '状态',
    dataIndex: 'enabled',
    key: 'enabled',
    render: value => <Badge status={value ? 'success' : 'default'} text={value ? '启用' : '停用'} />
  }, {
    title: '能力',
    dataIndex: 'capabilities',
    key: 'capabilities',
    render: value => Object.keys(value || {}).length ? Object.keys(value).map(key => <Tag key={key}>{key}</Tag>) : '-'
  }, {
    title: '版本',
    dataIndex: 'version',
    key: 'version',
    width: 80
  }, {
    title: '操作',
    key: 'actions',
    width: 300,
    render: (_, item) => <Space wrap><Button size="small" onClick={() => changeDeviceStatus(item)}>{item.enabled ? '停用' : '启用'}</Button><Button size="small" icon={<EditOutlined />} onClick={() => editDevice(item)}>编辑</Button><Button size="small" icon={<SettingOutlined />} onClick={() => openCredentials(item)}>凭证</Button><Popconfirm title="确认删除该设备及其凭证？" description="删除后不可恢复" onConfirm={() => deleteDevice(item)}><Button size="small" danger icon={<DeleteOutlined />}>删除</Button></Popconfirm></Space>
  }];
  return <Content className="content">
    <div className="page-heading"><div><Text className="eyebrow">DEVICE ONBOARDING</Text><Title level={2}>设备接入</Title><Text type="secondary">登记设备身份、控制启停状态并管理认证凭证</Text></div><Space><Button type="primary" icon={<PlusOutlined />} onClick={openNewDevice}>登记设备</Button><Button icon={<ReloadOutlined />} onClick={() => loadDevices(devicePage.page, devicePage.pageSize)}>刷新</Button></Space></div>
    {deviceError && <Alert className="device-alert" type="error" showIcon message="设备操作失败" description={deviceError} closable onClose={() => setDeviceError('')} />}
    {deviceNotice && <Alert className="device-alert" type="success" showIcon message={deviceNotice} closable onClose={() => setDeviceNotice('')} />}
    {generatedCredential && <Alert className="device-alert" type="warning" showIcon message="新凭证仅显示一次" description={<Text copyable code>{generatedCredential}</Text>} closable onClose={() => setGeneratedCredential('')} />}
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={24}>
        <Card title={<Space><ApiOutlined />设备注册清单</Space>} extra={<Tag color="blue">{devicePage.total || 0} 台</Tag>} bordered={false}>
          <Space className="device-filters" wrap><Input placeholder="产品 ID" value={deviceFilters.productId} onChange={event => setDeviceFilters({
              ...deviceFilters,
              productId: event.target.value
            })} /><Input.Search placeholder="设备 ID" value={deviceFilters.keyword} onChange={event => setDeviceFilters({
              ...deviceFilters,
              keyword: event.target.value
            })} onSearch={() => loadDevices(1, devicePage.pageSize)} enterButton="查询" /></Space>
          <Table rowKey={item => item.identity.productId + '/' + item.identity.deviceId} columns={deviceColumns} dataSource={devicePage.items || []} pagination={{
            current: devicePage.page,
            pageSize: devicePage.pageSize,
            total: devicePage.total,
            showSizeChanger: true,
            onChange: loadDevices
          }} locale={{
            emptyText: <Empty description="暂无登记设备" />
          }} scroll={{
            x: 760
          }} />
        </Card>
      </Col>
    </Row>
    <Modal title={<Space>{editingDevice ? <EditOutlined /> : <PlusOutlined />}{editingDevice ? '编辑设备' : '登记设备'}</Space>} open={deviceModalOpen} onCancel={() => {
      setDeviceModalOpen(false);
      setEditingDevice(null);
    }} footer={null} destroyOnHidden>
      <div className="device-form">
        <Input addonBefore="产品" disabled={Boolean(editingDevice)} value={deviceForm.productId} onChange={event => setDeviceForm({
          ...deviceForm,
          productId: event.target.value
        })} />
        <Input addonBefore="设备" disabled={Boolean(editingDevice)} placeholder="例如 agv-001" value={deviceForm.deviceId} onChange={event => setDeviceForm({
          ...deviceForm,
          deviceId: event.target.value
        })} />
        <Select value={deviceForm.protocolId} onChange={value => setDeviceForm({
          ...deviceForm,
          protocolId: value
        })} options={[{
          value: 'raw',
          label: 'Raw TCP'
        }, {
          value: 'mqtt',
          label: 'MQTT'
        }, {
          value: 'modbus-tcp',
          label: 'Modbus TCP'
        }]} />
        <Input.TextArea rows={4} value={deviceForm.capabilities} onChange={event => setDeviceForm({
          ...deviceForm,
          capabilities: event.target.value
        })} placeholder='能力 JSON，例如 {"lift":"supported"}' />
        <Input addonBefore="凭证类型" value={deviceForm.credentialType} onChange={event => setDeviceForm({
          ...deviceForm,
          credentialType: event.target.value
        })} />
        {!deviceForm.generateCredential && <Input.Password addonBefore="凭证" value={deviceForm.credential} onChange={event => setDeviceForm({
          ...deviceForm,
          credential: event.target.value
        })} />}
        <div className="device-switch-row"><Text>自动生成凭证</Text><Switch checked={deviceForm.generateCredential} onChange={checked => setDeviceForm({
            ...deviceForm,
            generateCredential: checked
          })} /></div>
        <div className="device-switch-row"><Text>登记后启用</Text><Switch checked={deviceForm.enabled} onChange={checked => setDeviceForm({
            ...deviceForm,
            enabled: checked
          })} /></div>
        <Space className="device-form-actions"><Button type="primary" icon={<SaveOutlined />} disabled={!deviceForm.productId.trim() || !deviceForm.deviceId.trim()} onClick={registerDevice}>{editingDevice ? '保存修改' : '登记设备'}</Button><Button onClick={() => {
            setDeviceModalOpen(false);
            setEditingDevice(null);
          }}>取消</Button></Space>
      </div>
    </Modal>
    <Modal title={credentialDevice ? `凭证管理：${credentialDevice.identity.productId}/${credentialDevice.identity.deviceId}` : '凭证管理'} open={Boolean(credentialDevice)} onCancel={() => setCredentialDevice(null)} footer={null} destroyOnHidden>
      <div className="credential-panel">
        <div><Text type="secondary">已配置类型</Text><div className="credential-tags">{credentialTypes.length ? credentialTypes.map(type => <Tag key={type} closable onClose={event => {
              event.preventDefault();
              deleteCredential(type);
            }}>{type}</Tag>) : <Text type="secondary">暂无凭证</Text>}</div></div>
        <Input addonBefore="类型" value={credentialForm.type} onChange={event => setCredentialForm({
          ...credentialForm,
          type: event.target.value
        })} />
        <Input.Password addonBefore="凭证" value={credentialForm.value} onChange={event => setCredentialForm({
          ...credentialForm,
          value: event.target.value
        })} />
        <Space wrap><Button type="primary" onClick={() => saveCredential(false)} disabled={!credentialForm.type.trim() || !credentialForm.value}>设置凭证</Button><Button onClick={() => saveCredential(true)} disabled={!credentialForm.type.trim()}>自动轮换</Button><Button icon={<CheckCircleOutlined />} onClick={verifyCredential} disabled={!credentialForm.value}>验证</Button></Space>
        {generatedCredential && <Alert type="warning" showIcon message="自动生成凭证仅显示一次" description={<Text copyable code>{generatedCredential}</Text>} />}
      </div>
    </Modal>
  </Content>;
}
