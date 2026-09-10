import React from 'react';
import Editor from '@monaco-editor/react';
import { Alert, Badge, Button, Card, Col, Descriptions, Divider, Empty, Input, Layout, List, Modal, Popconfirm, Progress, Row, Select, Space, Statistic, Switch, Table, Tag, Tooltip, Typography } from 'antd';
import { ApiOutlined, CheckCircleOutlined, ClusterOutlined, CloudServerOutlined, DatabaseOutlined, DeleteOutlined, EditOutlined, FileTextOutlined, HeartOutlined, PlusOutlined, ReloadOutlined, SaveOutlined, SettingOutlined, ThunderboltOutlined, BranchesOutlined } from '@ant-design/icons';
import OrchestrationCanvas from '../components/orchestration/OrchestrationCanvas';
import { ORCHESTRATION_CATEGORIES, SCRIPT_LANGUAGE_OPTIONS } from '../constants';
import { configureScriptEditor, defaultLanguageForEngine, shortTypeName, transportTarget } from '../utils';

const { Content } = Layout;
const { Text, Title } = Typography;

export default function ClusterPage(props) {
  const {
   cluster,
    clusterNodes,
    clusterSnapshot,
    load,
    localClusterPort
  } = props;
  const clusterColumns = [{
    title: '节点',
    dataIndex: 'nodeId',
    key: 'nodeId',
    render: value => <Text strong>{value}</Text>
  }, {
    title: '业务地址',
    dataIndex: 'address',
    key: 'address',
    render: value => <Text code>{value}</Text>
  }, {
    title: '集群通信地址',
    key: 'clusterAddress',
    render: (_, item) => <Text code>{item.metadata?.clusterAddress || '-'}</Text>
  }, {
    title: '容量',
    dataIndex: 'capacity',
    key: 'capacity'
  }, {
    title: '最后心跳',
    dataIndex: 'lastHeartbeat',
    key: 'lastHeartbeat',
    render: value => value ? new Date(value).toLocaleString() : '-'
  }, {
    title: '状态',
    key: 'status',
    render: (_, item) => <Badge status={item.nodeId === clusterSnapshot.nodeId ? 'success' : 'processing'} text={item.nodeId === clusterSnapshot.nodeId ? '本节点' : '在线'} />
  }];
  return <Content className="content">
    <div className="page-heading">
      <div><Text className="eyebrow">GATEWAY CLUSTER</Text><Title level={2}>节点集群</Title><Text type="secondary">查看 etcd 中的网关节点、心跳和集群内部通信状态</Text></div>
      <Space wrap><Badge status={cluster.enabled ? 'success' : 'default'} text={cluster.enabled ? '集群已启用' : '集群未启用'} /><Button icon={<ReloadOutlined />} onClick={load}>刷新集群状态</Button></Space>
    </div>
    {!cluster.enabled && <Alert type="warning" showIcon message="集群功能未启用" description="请启用 iot.cluster.enabled 并配置 etcd 节点注册 Provider。" />}
    <Row gutter={[16, 16]} className="metrics">
      <Col xs={24} sm={12} lg={6}><Card bordered={false}><Statistic title="在线节点" value={clusterNodes.length} prefix={<ClusterOutlined />} suffix="个" /></Card></Col>
      <Col xs={24} sm={12} lg={6}><Card bordered={false}><Statistic title="当前节点" value={clusterSnapshot.nodeId || '-'} prefix={<CloudServerOutlined />} /></Card></Col>
      <Col xs={24} sm={12} lg={6}><Card bordered={false}><Statistic title="节点注册中心" value={clusterSnapshot.providerId || 'UNKNOWN'} prefix={<DatabaseOutlined />} /></Card></Col>
      <Col xs={24} sm={12} lg={6}><Card bordered={false}><Statistic title="集群通信端口" value={localClusterPort} prefix={<ApiOutlined />} /></Card></Col>
    </Row>
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={8}><Card className="dashboard-section" title={<Space><HeartOutlined />本节点状态</Space>} bordered={false}>
        <div className="summary-list">
          <div><span>运行状态</span><Badge status={clusterSnapshot.running ? 'success' : 'error'} text={clusterSnapshot.running ? 'RUNNING' : 'STOPPED'} /></div>
          <div><span>etcd Provider</span><b>{clusterSnapshot.providerId || '-'}</b></div>
          <div><span>最后心跳</span><b>{clusterSnapshot.lastHeartbeat ? new Date(clusterSnapshot.lastHeartbeat).toLocaleString() : '-'}</b></div>
          <div><span>心跳错误</span><b>{clusterSnapshot.heartbeatErrors || 0}</b></div>
          <div><span>节点通信</span><Tag color="green">{localClusterPort} / internal</Tag></div>
        </div>
      </Card></Col>
      <Col xs={24} lg={16}><Card className="dashboard-section" title={<Space><ClusterOutlined />etcd 节点注册表</Space>} extra={<Tag color={clusterNodes.length ? 'green' : 'default'}>{clusterNodes.length} ONLINE</Tag>} bordered={false}>
        <Table rowKey="nodeId" columns={clusterColumns} dataSource={clusterNodes} pagination={{
            pageSize: 8
          }} locale={{
            emptyText: <Empty description="etcd 中暂无在线网关节点" />
          }} scroll={{
            x: 920
          }} />
      </Card></Col>
    </Row>
  </Content>;
}
