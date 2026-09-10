import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Editor from '@monaco-editor/react';
import { Graph } from '@antv/x6';
import { Alert, Badge, Button, Card, Col, Descriptions, Divider, Empty, Input, Layout, List, Modal, Popconfirm, Progress, Row, Select, Space, Statistic, Switch, Table, Tag, Tooltip, Typography } from 'antd';
import { ApiOutlined, CheckCircleOutlined, ClusterOutlined, CloudServerOutlined, DashboardOutlined, DatabaseOutlined, DeleteOutlined, EditOutlined, FileTextOutlined, HeartOutlined, PlusOutlined, ReloadOutlined, SaveOutlined, SettingOutlined, ThunderboltOutlined, BranchesOutlined } from '@ant-design/icons';
import DevicesPage from "../pages/DevicesPage";
import ScriptsPage from "../pages/ScriptsPage";
import ConfigurationPage from "../pages/ConfigurationPage";
import PluginsPage from "../pages/PluginsPage";
import ClusterPage from "../pages/ClusterPage";
import OrchestrationPage from "../pages/OrchestrationPage";
import DashboardPage from "../pages/DashboardPage";
import { getJson, readMutationResponse } from "../services/http";
import { durationToMs } from "../utils";
const { Content, Header, Sider } = Layout;
const { Text, Title } = Typography;
const fallback = {
  status: 'UNKNOWN',
  components: {
    deviceRegistry: 'Unknown',
    sessionRepository: 'Unknown',
    messageBus: 'Unknown'
  }
};
export default function App() {
  const [status, setStatus] = useState(fallback);
  const [components, setComponents] = useState([]);
  const [providers, setProviders] = useState([]);
  const [runtime, setRuntime] = useState({
    protocol: {
      protocolIds: []
    },
    transports: []
  });
  const [cluster, setCluster] = useState({
    enabled: false,
    snapshot: null,
    nodes: []
  });
  const [view, setView] = useState('dashboard');
  const [orchestrations, setOrchestrations] = useState({
    definitions: []
  });
  const [orchestration, setOrchestration] = useState({
    id: 'default',
    name: '默认机器人网关',
    version: 1,
    status: 'DRAFT',
    nodes: [],
    edges: [],
    metadata: {}
  });
  const [orchestrationMessage, setOrchestrationMessage] = useState('');
  const [orchestrationCatalog, setOrchestrationCatalog] = useState({
    categories: []
  });
  const [selectedOrchestrationNode, setSelectedOrchestrationNode] = useState(null);
  const [scripts, setScripts] = useState({
    scripts: [],
    engines: []
  });
  const [selectedScript, setSelectedScript] = useState(null);
  const [scriptForm, setScriptForm] = useState({
    scriptId: '',
    name: '',
    engineId: 'aviator',
    language: 'aviator',
    source: 'true',
    permissions: '',
    triggers: 'MESSAGE',
    timeoutMs: 2000
  });
  const [scriptDebugInput, setScriptDebugInput] = useState('{}');
  const [scriptResult, setScriptResult] = useState(null);
  const [scriptMessage, setScriptMessage] = useState('');
  const [scriptError, setScriptError] = useState('');
  const [spi, setSpi] = useState({
    services: [],
    handshakeProviders: [],
    authenticators: []
  });
  const [external, setExternal] = useState({
    enabled: false,
    plugins: [],
    errors: {}
  });
  const [configuration, setConfiguration] = useState([]);
  const [configurationMeta, setConfigurationMeta] = useState({
    provider: 'UNKNOWN',
    details: {}
  });
  const [memory, setMemory] = useState({
    values: [],
    parsed: {},
    parserErrors: {}
  });
  const [editingKey, setEditingKey] = useState(null);
  const [editingValue, setEditingValue] = useState('');
  const [newKey, setNewKey] = useState('');
  const [newValue, setNewValue] = useState('');
  const [configurationError, setConfigurationError] = useState('');
  const [configurationNotice, setConfigurationNotice] = useState('');
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState();
  const [debugRequest, setDebugRequest] = useState({
    protocolId: 'raw',
    transportId: 'tcp',
    remoteAddress: '127.0.0.1:10001',
    handshakeProviderId: 'vendor-pipe-v1',
    encoding: 'text',
    payload: 'HELLO|robot|agv-001|secret'
  });
  const [debugResult, setDebugResult] = useState(null);
  const [debugging, setDebugging] = useState(false);
  const [pluginValidation, setPluginValidation] = useState(null);
  const [devicePage, setDevicePage] = useState({
    items: [],
    total: 0,
    page: 1,
    pageSize: 20
  });
  const [deviceFilters, setDeviceFilters] = useState({
    productId: '',
    keyword: ''
  });
  const [deviceForm, setDeviceForm] = useState({
    productId: 'robot',
    deviceId: '',
    protocolId: 'raw',
    enabled: true,
    capabilities: '{}',
    credentialType: 'secret',
    credential: '',
    generateCredential: true
  });
  const [deviceError, setDeviceError] = useState('');
  const [deviceNotice, setDeviceNotice] = useState('');
  const [credentialDevice, setCredentialDevice] = useState(null);
  const [credentialTypes, setCredentialTypes] = useState([]);
  const [credentialForm, setCredentialForm] = useState({
    type: 'secret',
    value: ''
  });
  const [generatedCredential, setGeneratedCredential] = useState('');
  const [editingDevice, setEditingDevice] = useState(null);
  const [deviceModalOpen, setDeviceModalOpen] = useState(false);
  const [dashboardSections, setDashboardSections] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('iot-dashboard-sections') || '{}');
      return {
        providers: saved.providers !== false,
        components: saved.components !== false,
        summary: saved.summary !== false
      };
    } catch {
      return {
        providers: true,
        components: true,
        summary: true
      };
    }
  });
  const [activeDashboardSection, setActiveDashboardSection] = useState('components');
  const dashboardRefs = useRef({});
  const [spiSections, setSpiSections] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('iot-spi-sections') || '{}');
      return {
        services: saved.services !== false,
        providers: saved.providers !== false,
        external: saved.external !== false,
        debug: saved.debug !== false
      };
    } catch {
      return {
        services: true,
        providers: true,
        external: true,
        debug: true
      };
    }
  });
  const [activeSpiSection, setActiveSpiSection] = useState('services');
  const spiRefs = useRef({});
  const load = useCallback(async () => {
    try {
      const [nextStatus, nextComponents, nextProviders, nextRuntime, nextCluster] = await Promise.all([getJson('/api/iot/gateway/status'), getJson('/api/iot/gateway/components'), getJson('/api/iot/gateway/providers'), getJson('/api/iot/gateway/runtime'), getJson('/api/iot/gateway/cluster')]);
      setStatus(nextStatus);
      setComponents(nextComponents.components || []);
      setProviders(nextProviders.providers || []);
      setRuntime(nextRuntime);
      setCluster(nextCluster);
      setError('');
      setUpdatedAt(new Date());
    } catch (err) {
      setError(err.message || 'Gateway API unavailable');
    }
  }, []);
  const loadOrchestrations = useCallback(async () => {
    try {
      const [definitions, catalog] = await Promise.all([getJson('/api/iot/gateway/orchestrations'), getJson('/api/iot/gateway/orchestrations/catalog')]);
      setOrchestrations(definitions);
      setOrchestrationCatalog(catalog);
    } catch (err) {
      setOrchestrationMessage(err.message || '编排 API unavailable');
    }
  }, []);
  const saveOrchestration = async () => {
    try {
      const response = await fetch(`/api/iot/gateway/orchestrations/${encodeURIComponent(orchestration.id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(orchestration)
      });
      const result = await readMutationResponse(response);
      setOrchestration(result.definition);
      setOrchestrationMessage(`草稿已保存，版本 v${result.definition.version}`);
      await loadOrchestrations();
    } catch (err) {
      setOrchestrationMessage(err.message || '编排保存失败');
    }
  };
  const addOrchestrationNode = (category, plugin) => setOrchestration(current => ({
    ...current,
    nodes: [...current.nodes, {
      id: `${category}-${plugin?.id || 'plugin'}-${Date.now()}`,
      category,
      pluginId: plugin?.id || `${category}-plugin`,
      name: plugin?.name || plugin?.id || category,
      config: {},
      enabled: true
    }]
  }));
  const updateOrchestrationNode = (nodeId, patch) => setOrchestration(current => ({
    ...current,
    nodes: current.nodes.map(node => node.id === nodeId ? {
      ...node,
      ...patch
    } : node)
  }));
  const selectOrchestrationNode = useCallback(nodeId => setSelectedOrchestrationNode(nodeId), []);
  const validateOrchestration = async () => {
    try {
      const result = await getJson(`/api/iot/gateway/orchestrations/${encodeURIComponent(orchestration.id)}/validate`);
      setOrchestrationMessage(result.valid ? '拓扑校验通过' : result.errors.join('; '));
    } catch (err) {
      setOrchestrationMessage(err.message);
    }
  };
  const orchestrationAction = async action => {
    try {
      const response = await fetch(`/api/iot/gateway/orchestrations/${encodeURIComponent(orchestration.id)}/${action}`, {
        method: 'POST'
      });
      const result = await readMutationResponse(response);
      if (action === 'dry-run') setOrchestrationMessage(`Dry-run ${result.valid ? '通过' : '失败'}：${result.steps?.length || 0} 个节点`);else {
        setOrchestration(result);
        setOrchestrationMessage(`${action === 'publish' ? '编排已发布' : '编排已回滚'}，版本 v${result.version}`);
        await loadOrchestrations();
      }
    } catch (err) {
      setOrchestrationMessage(err.message || '编排操作失败');
    }
  };
  useEffect(() => {
    let disposed = false;
    let timer;
    const refresh = async () => {
      if (disposed) return;
      await load();
      if (!disposed) timer = setTimeout(refresh, 10000);
    };
    refresh();
    return () => {
      disposed = true;
      clearTimeout(timer);
    };
  }, [load]);
  const loadConfiguration = useCallback(async () => {
    try {
      const [list, meta, nextMemory] = await Promise.all([getJson('/api/iot/gateway/configuration'), getJson('/api/iot/gateway/configuration/meta'), getJson('/api/iot/gateway/configuration/memory')]);
      setConfiguration(list.values || []);
      setConfigurationMeta(meta);
      setMemory(nextMemory);
      setConfigurationError('');
    } catch (err) {
      setConfigurationError(err.message || 'Configuration API unavailable');
    }
  }, []);
  const loadSpi = useCallback(async () => {
    try {
      const [nextSpi, nextExternal] = await Promise.all([getJson('/api/iot/gateway/spi'), getJson('/api/iot/gateway/plugins/external')]);
      setSpi(nextSpi);
      setExternal(nextExternal);
    } catch (err) {
      setError(err.message || 'SPI API unavailable');
    }
  }, []);
  const rescanExternalPlugins = async () => {
    try {
      const response = await fetch('/api/iot/gateway/plugins/external/rescan', {
        method: 'POST'
      });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      await loadSpi();
    } catch (err) {
      setError(err.message || '插件扫描失败');
    }
  };
  const reloadExternalPlugin = async pluginId => {
    try {
      const response = await fetch(`/api/iot/gateway/plugins/external/${encodeURIComponent(pluginId)}/reload`, {
        method: 'POST'
      });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      await loadSpi();
    } catch (err) {
      setError(err.message || '插件重新加载失败');
    }
  };
  const disableExternalPlugin = async pluginId => {
    try {
      const response = await fetch(`/api/iot/gateway/plugins/external/${encodeURIComponent(pluginId)}/disable`, {
        method: 'POST'
      });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      await loadSpi();
    } catch (err) {
      setError(err.message || '插件禁用失败');
    }
  };
  const enableExternalPlugin = async jar => {
    try {
      const response = await fetch('/api/iot/gateway/plugins/external/enable', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          jar
        })
      });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      await loadSpi();
    } catch (err) {
      setError(err.message || '插件启用失败');
    }
  };
  const promptEnableExternalPlugin = () => {
    const jar = window.prompt('请输入要启用的插件 JAR 绝对路径');
    if (jar?.trim()) enableExternalPlugin(jar.trim());
  };
  const validateExternalPlugin = async () => {
    const jar = window.prompt('请输入要验证的插件 JAR 绝对路径');
    if (!jar?.trim()) return;
    try {
      const response = await fetch('/api/iot/gateway/plugins/external/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          jar: jar.trim()
        })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || `${response.status} ${response.statusText}`);
      setPluginValidation(result);
    } catch (err) {
      setError(err.message || '插件验证失败');
    }
  };
  const upgradeExternalPlugin = async pluginId => {
    const jar = window.prompt('请输入新版本 JAR 的绝对路径');
    if (!jar?.trim()) return;
    try {
      const response = await fetch(`/api/iot/gateway/plugins/external/${encodeURIComponent(pluginId)}/upgrade`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          jar: jar.trim()
        })
      });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      await loadSpi();
    } catch (err) {
      setError(err.message || '插件升级失败');
    }
  };
  const rollbackExternalPlugin = async pluginId => {
    try {
      const response = await fetch(`/api/iot/gateway/plugins/external/${encodeURIComponent(pluginId)}/rollback`, {
        method: 'POST'
      });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      await loadSpi();
    } catch (err) {
      setError(err.message || '插件回滚失败');
    }
  };
  const debugHandshake = async () => {
    setDebugging(true);
    try {
      const response = await fetch('/api/iot/gateway/spi/handshake/debug', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(debugRequest)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || `${response.status} ${response.statusText}`);
      setDebugResult(result);
    } catch (err) {
      setDebugResult({
        error: err.message || '握手调试失败'
      });
    } finally {
      setDebugging(false);
    }
  };
  useEffect(() => {
    if (view === 'configuration') loadConfiguration();
  }, [view, loadConfiguration]);
  useEffect(() => {
    if (view === 'plugins') loadSpi();
  }, [view, loadSpi]);
  const updateDashboardSections = next => {
    setDashboardSections(next);
    localStorage.setItem('iot-dashboard-sections', JSON.stringify(next));
  };
  const focusDashboardSection = section => {
    if (!dashboardSections[section]) return;
    setActiveDashboardSection(section);
    dashboardRefs.current[section]?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  };
  const updateSpiSections = next => {
    setSpiSections(next);
    localStorage.setItem('iot-spi-sections', JSON.stringify(next));
  };
  const focusSpiSection = section => {
    if (!spiSections[section]) return;
    setActiveSpiSection(section);
    spiRefs.current[section]?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  };
  const loadScripts = useCallback(async () => {
    try {
      const result = await getJson('/api/iot/gateway/scripts');
      setScripts(result);
      setScriptError('');
    } catch (err) {
      setScriptError(err.message || '脚本 API 不可用');
    }
  }, []);
  useEffect(() => {
    if (view === 'scripts') loadScripts();
  }, [view, loadScripts]);
  const chooseScript = async script => {
    try {
      const item = await getJson(`/api/iot/gateway/scripts/${encodeURIComponent(script.scriptId)}`);
      setSelectedScript(item);
      setScriptForm({
        scriptId: item.scriptId,
        name: item.name,
        engineId: item.engineId,
        language: item.language,
        source: item.source,
        permissions: [...(item.permissions || [])].join(','),
        triggers: [...(item.triggers || [])].join(','),
        timeoutMs: durationToMs(item.timeout)
      });
      setScriptResult(null);
    } catch (err) {
      setScriptError(err.message || '脚本读取失败');
    }
  };
  const newScript = () => {
    setSelectedScript(null);
    setScriptForm({
      scriptId: `route-${Date.now()}`,
      name: '新脚本',
      engineId: 'aviator',
      language: 'aviator',
      source: 'true',
      permissions: '',
      triggers: 'MESSAGE',
      timeoutMs: 2000
    });
    setScriptResult(null);
  };
  const saveScript = async () => {
    try {
      const response = await fetch(`/api/iot/gateway/scripts/${encodeURIComponent(scriptForm.scriptId)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...scriptForm,
          permissions: scriptForm.permissions.split(',').map(item => item.trim()).filter(Boolean),
          triggers: scriptForm.triggers.split(',').map(item => item.trim()).filter(Boolean),
          timeoutMs: Number(scriptForm.timeoutMs) || 2000,
          metadata: {}
        })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || `${response.status} ${response.statusText}`);
      setSelectedScript(result.script);
      setScriptMessage(result.validation.valid ? '脚本已保存，语法校验通过' : '脚本已保存，但校验未通过');
      await loadScripts();
      await chooseScript(result.script);
    } catch (err) {
      setScriptError(err.message || '脚本保存失败');
    }
  };
  const scriptAction = async (action, body) => {
    if (!selectedScript) return;
    try {
      const response = await fetch(`/api/iot/gateway/scripts/${encodeURIComponent(selectedScript.scriptId)}${action}`, {
        method: action === '/enabled' ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: body ? JSON.stringify(body) : undefined
      });
      const result = response.status === 204 ? null : await response.json();
      if (!response.ok) throw new Error(result?.message || `${response.status} ${response.statusText}`);
      if (action !== '/validate') setSelectedScript(result || selectedScript);
      setScriptMessage(action === '/validate' ? result.valid ? '脚本校验通过' : '脚本校验未通过' : '操作已完成');
      await loadScripts();
      if (action !== '/validate') await chooseScript(selectedScript);
    } catch (err) {
      setScriptError(err.message || '脚本操作失败');
    }
  };
  const debugScript = async () => {
    try {
      const input = JSON.parse(scriptDebugInput || '{}');
      const response = await fetch(`/api/iot/gateway/scripts/${encodeURIComponent(selectedScript.scriptId)}/debug`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          traceId: `console-${Date.now()}`,
          trigger: 'MANUAL',
          input,
          attributes: {}
        })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || `${response.status} ${response.statusText}`);
      setScriptResult(result);
    } catch (err) {
      setScriptResult({
        status: 'ERROR',
        reason: err.message || '调试失败'
      });
    }
  };
  const deleteScript = async () => {
    if (!selectedScript) return;
    try {
      const response = await fetch(`/api/iot/gateway/scripts/${encodeURIComponent(selectedScript.scriptId)}`, {
        method: 'DELETE'
      });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      setSelectedScript(null);
      setScriptMessage('脚本已删除');
      await loadScripts();
      newScript();
    } catch (err) {
      setScriptError(err.message || '脚本删除失败');
    }
  };
  const loadDevices = useCallback(async (page = 1, pageSize = devicePage.pageSize) => {
    try {
      const query = new URLSearchParams({
        productId: deviceFilters.productId,
        keyword: deviceFilters.keyword,
        page: String(page),
        pageSize: String(pageSize)
      });
      setDevicePage(await getJson(`/api/iot/gateway/devices?${query}`));
      setDeviceError('');
    } catch (err) {
      setDeviceError(err.message || '设备注册中心不可用');
    }
  }, [deviceFilters, devicePage.pageSize]);
  useEffect(() => {
    if (view === 'devices') loadDevices();
  }, [view, loadDevices]);
  const registerDevice = async () => {
    try {
      let capabilities;
      try {
        capabilities = JSON.parse(deviceForm.capabilities || '{}');
      } catch {
        throw new Error('能力定义必须是 JSON 对象');
      }
      const editing = editingDevice;
      const url = editing ? `/api/iot/gateway/devices/${encodeURIComponent(editing.productId)}/${encodeURIComponent(editing.deviceId)}` : '/api/iot/gateway/devices';
      const response = await fetch(url, {
        method: editing ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...deviceForm,
          capabilities
        })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || `${response.status} ${response.statusText}`);
      setGeneratedCredential(result.generatedCredential || '');
      setDeviceNotice(editing ? `设备 ${editing.productId}/${editing.deviceId} 已更新` : `设备 ${result.device.identity.productId}/${result.device.identity.deviceId} 已登记`);
      setEditingDevice(null);
      setDeviceModalOpen(false);
      setDeviceForm({
        ...deviceForm,
        deviceId: '',
        credential: ''
      });
      await loadDevices();
    } catch (err) {
      setDeviceError(err.message || '设备登记失败');
    }
  };
  const editDevice = item => {
    setEditingDevice(item.identity);
    setDeviceForm({
      productId: item.identity.productId,
      deviceId: item.identity.deviceId,
      protocolId: item.protocolId,
      enabled: item.enabled,
      capabilities: JSON.stringify(item.capabilities || {}, null, 2),
      credentialType: 'secret',
      credential: '',
      generateCredential: false
    });
    setDeviceModalOpen(true);
  };
  const openNewDevice = () => {
    setEditingDevice(null);
    setGeneratedCredential('');
    setDeviceForm({
      productId: 'robot',
      deviceId: '',
      protocolId: 'raw',
      enabled: true,
      capabilities: '{}',
      credentialType: 'secret',
      credential: '',
      generateCredential: true
    });
    setDeviceModalOpen(true);
  };
  const deleteDevice = async item => {
    try {
      const {
        productId,
        deviceId
      } = item.identity;
      const response = await fetch(`/api/iot/gateway/devices/${encodeURIComponent(productId)}/${encodeURIComponent(deviceId)}`, {
        method: 'DELETE'
      });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      if (editingDevice?.productId === productId && editingDevice?.deviceId === deviceId) {
        setEditingDevice(null);
        setDeviceModalOpen(false);
      }
      setDeviceNotice(`设备 ${productId}/${deviceId} 已删除`);
      await loadDevices(1, devicePage.pageSize);
    } catch (err) {
      setDeviceError(err.message || '设备删除失败');
    }
  };
  const changeDeviceStatus = async item => {
    try {
      const {
        productId,
        deviceId
      } = item.identity;
      const response = await fetch(`/api/iot/gateway/devices/${encodeURIComponent(productId)}/${encodeURIComponent(deviceId)}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          enabled: !item.enabled
        })
      });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      await loadDevices(devicePage.page, devicePage.pageSize);
    } catch (err) {
      setDeviceError(err.message || '设备状态更新失败');
    }
  };
  const openCredentials = async item => {
    try {
      const {
        productId,
        deviceId
      } = item.identity;
      const result = await getJson(`/api/iot/gateway/devices/${encodeURIComponent(productId)}/${encodeURIComponent(deviceId)}/credentials`);
      setCredentialDevice(item);
      setCredentialTypes(result.credentialTypes || []);
      setCredentialForm({
        type: 'secret',
        value: ''
      });
      setGeneratedCredential('');
    } catch (err) {
      setDeviceError(err.message || '凭证信息读取失败');
    }
  };
  const saveCredential = async generate => {
    if (!credentialDevice) return;
    try {
      const {
        productId,
        deviceId
      } = credentialDevice.identity;
      const response = await fetch(`/api/iot/gateway/devices/${encodeURIComponent(productId)}/${encodeURIComponent(deviceId)}/credentials`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          type: credentialForm.type,
          value: credentialForm.value,
          generate
        })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || `${response.status} ${response.statusText}`);
      setCredentialTypes(result.credentialTypes || []);
      setGeneratedCredential(result.generatedCredential || '');
      setCredentialForm({
        ...credentialForm,
        value: ''
      });
      await loadDevices(devicePage.page, devicePage.pageSize);
      const refreshed = await getJson(`/api/iot/gateway/devices/${encodeURIComponent(productId)}/${encodeURIComponent(deviceId)}/credentials`);
      setCredentialTypes(refreshed.credentialTypes || []);
    } catch (err) {
      setDeviceError(err.message || '凭证设置失败');
    }
  };
  const verifyCredential = async () => {
    if (!credentialDevice) return;
    try {
      const {
        productId,
        deviceId
      } = credentialDevice.identity;
      const response = await fetch(`/api/iot/gateway/devices/${encodeURIComponent(productId)}/${encodeURIComponent(deviceId)}/credentials/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(credentialForm)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || `${response.status} ${response.statusText}`);
      setDeviceNotice(result.verified ? '凭证验证通过' : '凭证验证失败');
    } catch (err) {
      setDeviceError(err.message || '凭证验证失败');
    }
  };
  const deleteCredential = async type => {
    if (!credentialDevice) return;
    try {
      const {
        productId,
        deviceId
      } = credentialDevice.identity;
      const response = await fetch(`/api/iot/gateway/devices/${encodeURIComponent(productId)}/${encodeURIComponent(deviceId)}/credentials/${encodeURIComponent(type)}`, {
        method: 'DELETE'
      });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      await loadDevices(devicePage.page, devicePage.pageSize);
      const refreshed = await getJson(`/api/iot/gateway/devices/${encodeURIComponent(productId)}/${encodeURIComponent(deviceId)}/credentials`);
      setCredentialTypes(refreshed.credentialTypes || []);
    } catch (err) {
      setDeviceError(err.message || '凭证删除失败');
    }
  };
  const saveConfiguration = async (key, value, revision) => {
    try {
      const response = revision ? await fetch('/api/iot/gateway/configuration/cas', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          key,
          value,
          expectedRevision: revision
        })
      }) : await fetch('/api/iot/gateway/configuration', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          key,
          value
        })
      });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      const result = await response.json();
      if (revision && !result.applied) throw new Error('配置已被其他节点修改，请刷新后重试');
      setEditingKey(null);
      setConfigurationNotice(`已保存 ${key}，其他网关节点将通过 watch 同步`);
      await loadConfiguration();
    } catch (err) {
      setConfigurationError(err.message || '保存配置失败');
    }
  };
  const deleteConfiguration = async item => {
    try {
      const response = await fetch(`/api/iot/gateway/configuration?key=${encodeURIComponent(item.key)}&expectedRevision=${encodeURIComponent(item.revision)}`, {
        method: 'DELETE'
      });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      const result = await response.json();
      if (!result.applied) throw new Error('配置已被其他节点修改，请刷新后重试');
      setConfigurationNotice(`已删除 ${item.key}`);
      await loadConfiguration();
    } catch (err) {
      setConfigurationError(err.message || '删除配置失败');
    }
  };
  const activeCount = components.filter(item => item.status === 'UP').length;
  const healthyProviderCount = providers.filter(item => item.health?.status === 'UP').length;
  const groups = useMemo(() => new Set(components.map(item => item.module)).size, [components]);
  const transport = runtime.transports?.find(item => item.transportId === 'tcp') || runtime.transports?.[0];
  const clusterNodes = cluster.nodes || [];
  const clusterSnapshot = cluster.snapshot || {};
  const localClusterPort = String(clusterNodes.find(item => item.nodeId === clusterSnapshot.nodeId)?.metadata?.clusterPort || '-');
  const columns = [{
    title: '组件',
    dataIndex: 'name',
    key: 'name',
    render: value => <Text strong>{value}</Text>
  }, {
    title: '模块',
    dataIndex: 'module',
    key: 'module',
    render: value => <Tag color="blue">{value}</Tag>
  }, {
    title: '实现',
    dataIndex: 'implementation',
    key: 'implementation',
    ellipsis: true
  }, {
    title: '状态',
    dataIndex: 'status',
    key: 'status',
    render: value => {
      const badge = value === 'UP' ? 'success' : value === 'DEGRADED' ? 'warning' : value === 'DOWN' ? 'error' : value === 'REGISTERED' ? 'processing' : 'default';
      return <Badge status={badge} text={value} />;
    }
  }];
  const healthBadge = value => {
    const status = value === 'UP' ? 'success' : value === 'DEGRADED' ? 'warning' : value === 'UNKNOWN' ? 'default' : 'error';
    return <Badge status={status} text={value || 'UNKNOWN'} />;
  };
  const providerColumns = [{
    title: '职责',
    dataIndex: 'providerType',
    key: 'providerType',
    render: value => <Tag color="geekblue">{value}</Tag>
  }, {
    title: 'Provider',
    dataIndex: 'providerId',
    key: 'providerId',
    render: value => <Text strong>{value}</Text>
  }, {
    title: '健康状态',
    key: 'health',
    render: (_, item) => healthBadge(item.health?.status)
  }, {
    title: '延迟',
    key: 'latency',
    render: (_, item) => item.health?.details?.latencyMs == null ? '-' : `${item.health.details.latencyMs} ms`
  }, {
    title: '探测结果',
    key: 'message',
    render: (_, item) => <Text type={item.health?.status === 'DOWN' ? 'danger' : 'secondary'}>{item.health?.message || 'Local provider ready'}</Text>
  }, {
    title: '目标',
    key: 'target',
    ellipsis: true,
    render: (_, item) => {
      const details = item.health?.details || {};
      return details.topic || details.service || details.dataId || details.connectString || details.endpoints?.join(', ') || details.rootPath || details.rootPrefix || details.nameServer || (details.snapshot ? transportTarget(details.snapshot) : details.command) || 'local';
    }
  }];
  const devicesView = <DevicesPage {...{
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
  }} />;
  const scriptsView = <ScriptsPage {...{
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
  }} />;
  const configurationView = <ConfigurationPage {...{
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
  }} />;
  const pluginView = <PluginsPage {...{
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
  }} />;
  const clusterView = <ClusterPage {...{
    cluster,
    clusterNodes,
    clusterSnapshot,
    load,
    localClusterPort
  }} />;
  const orchestrationView = <OrchestrationPage {...{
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
  }} />;
  return <Layout className="app-shell">
    <Sider width={244} className="app-sider">
      <div className="brand"><div className="brand-mark"><DashboardOutlined /></div><div><b>IoT Gateway</b><span>Control Center</span></div></div>
      <div className={`nav-item ${view === 'dashboard' ? 'active' : ''}`} onClick={() => setView('dashboard')}><DashboardOutlined /> 运行监控</div>
      <div className={`nav-item ${view === 'devices' ? 'active' : ''}`} onClick={() => setView('devices')}><ApiOutlined /> 设备接入</div>
      <div className={`nav-item ${view === 'cluster' ? 'active' : ''}`} onClick={() => setView('cluster')}><ClusterOutlined /> 节点集群</div>
      <div className={`nav-item ${view === 'configuration' ? 'active' : ''}`} onClick={() => setView('configuration')}><SettingOutlined /> 配置管理</div>
      <div className={`nav-item ${view === 'scripts' ? 'active' : ''}`} onClick={() => setView('scripts')}><FileTextOutlined /> 脚本编排</div>
      <div className={`nav-item ${view === 'plugins' ? 'active' : ''}`} onClick={() => setView('plugins')}><ThunderboltOutlined /> SPI 插件</div>
      <div className={`nav-item ${view === 'orchestration' ? 'active' : ''}`} onClick={() => {
        setView('orchestration');
        loadOrchestrations();
      }}><BranchesOutlined /> 网关编排</div>
    </Sider>
    <Layout>
      <Header className="topbar"><Space><CloudServerOutlined /><Text strong>网关运行监控</Text><Tag color="cyan">DEV</Tag></Space><Space><Text type="secondary">自动刷新 10s</Text><ReloadOutlined onClick={load} className="clickable" /></Space></Header>
      {view === 'devices' ? devicesView : view === 'cluster' ? clusterView : view === 'configuration' ? configurationView : view === 'scripts' ? scriptsView : view === 'plugins' ? pluginView : view === 'orchestration' ? orchestrationView : <DashboardPage {...{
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
      }} />}
    </Layout>
  </Layout>;
}
