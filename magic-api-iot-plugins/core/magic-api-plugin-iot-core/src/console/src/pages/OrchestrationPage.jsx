import React from 'react';
import Editor from '@monaco-editor/react';
import { Alert, Badge, Button, Card, Col, Descriptions, Divider, Empty, Input, Layout, List, Modal, Popconfirm, Progress, Row, Select, Space, Statistic, Switch, Table, Tag, Tooltip, Typography } from 'antd';
import { ApiOutlined, CheckCircleOutlined, ClusterOutlined, CloudServerOutlined, DatabaseOutlined, DeleteOutlined, EditOutlined, FileTextOutlined, HeartOutlined, PlusOutlined, ReloadOutlined, SaveOutlined, SettingOutlined, ThunderboltOutlined, BranchesOutlined } from '@ant-design/icons';
import OrchestrationCanvas from '../components/orchestration/OrchestrationCanvas';
import { ORCHESTRATION_CATEGORIES, SCRIPT_LANGUAGE_OPTIONS } from '../constants';
import { configureScriptEditor, defaultLanguageForEngine, shortTypeName, transportTarget } from '../utils';

const { Content } = Layout;
const { Text, Title } = Typography;

export default function OrchestrationPage(props) {
  const {
   addOrchestrationNode,
    loadOrchestrations,
    orchestration,
    orchestrationAction,
    orchestrationCatalog,
    orchestrationMessage,
    orchestrations,
    saveOrchestration,
    selectOrchestrationNode,
    selectedOrchestrationNode,
    setOrchestration,
    setOrchestrationMessage,
    setSelectedOrchestrationNode,
    updateOrchestrationNode,
    validateOrchestration
  } = props;
  return <Content className="content">
    <div className="page-heading"><div><Text className="eyebrow">GATEWAY ORCHESTRATION</Text><Title level={2}>网关编排</Title><Text type="secondary">按接入、握手、鉴权、协议解析和分发拼装运行链路</Text></div><Space wrap><Tag color={orchestration.status === 'PUBLISHED' ? 'green' : 'blue'}>v{orchestration.version} {orchestration.status}</Tag><Button icon={<ReloadOutlined />} onClick={loadOrchestrations}>刷新</Button><Button onClick={validateOrchestration}>校验拓扑</Button><Button onClick={() => orchestrationAction('dry-run')}>Dry-run</Button><Button onClick={() => orchestrationAction('rollback')}>回滚</Button><Button onClick={() => orchestrationAction('publish')}>发布</Button><Button type="primary" icon={<SaveOutlined />} onClick={saveOrchestration}>保存草稿</Button></Space></div>
    {orchestrationMessage && <Alert className="orchestration-notice" type="info" message={orchestrationMessage} closable onClose={() => setOrchestrationMessage('')} />}
    <Row gutter={[16, 16]} className="orchestration-layout">
      <Col xs={24} lg={5}><Card title="插件目录" bordered={false}><div className="orchestration-catalog">{(orchestrationCatalog.categories?.length ? orchestrationCatalog.categories : ORCHESTRATION_CATEGORIES.map(([id, name]) => ({
              id,
              name,
              plugins: []
            }))).map(category => <div className="orchestration-catalog-group" key={category.id}><Text strong>{category.name}</Text>{category.plugins?.length ? category.plugins.map(plugin => <Button key={`${category.id}-${plugin.id}`} block className="orchestration-add" icon={<PlusOutlined />} onClick={() => addOrchestrationNode(category.id, plugin)}><span>{plugin.name || plugin.id}</span>{(plugin.external || plugin.source !== 'classpath') && <Tag color="purple">外部</Tag>}</Button>) : <Text type="secondary" className="orchestration-empty">暂无已发现插件</Text>}</div>)}</div></Card><Card title="已有编排" className="orchestration-library" bordered={false}><List size="small" dataSource={orchestrations.definitions || []} locale={{
            emptyText: '暂无已保存编排'
          }} renderItem={item => <List.Item className="clickable" onClick={() => setOrchestration(item)}>{item.name}<Tag>{item.status}</Tag></List.Item>} /></Card></Col>
      <Col xs={24} lg={13}><Card title={<Space><BranchesOutlined />{orchestration.name}</Space>} bordered={false}><OrchestrationCanvas definition={orchestration} onChange={setOrchestration} onSelectNode={selectOrchestrationNode} /></Card><Card title="链路预览" className="orchestration-log" bordered={false}><pre>{orchestration.nodes.filter(node => node.enabled).map((node, index) => `${String(index + 1).padStart(2, '0')}  ${node.category}  ${node.pluginId}`).join('\n') || '尚未添加节点'}</pre></Card></Col>
      <Col xs={24} lg={6}><Card title="节点配置" bordered={false}>{(() => {
            const node = orchestration.nodes.find(item => item.id === selectedOrchestrationNode);
            return node ? <Space direction="vertical" className="orchestration-config" size="middle"><div><Text type="secondary">节点 ID</Text><div className="orchestration-config-id">{node.id}</div></div><Input addonBefore="名称" value={node.name} onChange={event => updateOrchestrationNode(node.id, {
                name: event.target.value
              })} /><Input addonBefore="插件" value={node.pluginId} onChange={event => updateOrchestrationNode(node.id, {
                pluginId: event.target.value
              })} /><Input.TextArea rows={7} value={JSON.stringify(node.config || {}, null, 2)} onChange={event => {
                try {
                  updateOrchestrationNode(node.id, {
                    config: JSON.parse(event.target.value)
                  });
                } catch {/* wait for valid JSON */}
              }} /><Space><Switch checked={node.enabled} onChange={enabled => updateOrchestrationNode(node.id, {
                  enabled
                })} /><Text>启用节点</Text><Button danger icon={<DeleteOutlined />} onClick={() => {
                  setOrchestration(current => ({
                    ...current,
                    nodes: current.nodes.filter(item => item.id !== node.id),
                    edges: current.edges.filter(edge => edge.from !== node.id && edge.to !== node.id)
                  }));
                  setSelectedOrchestrationNode(null);
                }}>删除</Button></Space></Space> : <Empty description="点击画布节点配置" />;
          })()}</Card></Col>
    </Row>
  </Content>;
}
