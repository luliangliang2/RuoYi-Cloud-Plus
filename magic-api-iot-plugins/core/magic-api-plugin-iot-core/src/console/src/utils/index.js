import { SCRIPT_LANGUAGE_OPTIONS } from '../constants';
export function transportTarget(snapshot) {
  if (!snapshot) return '';
  return snapshot.bindAddress?.includes('://') ? snapshot.bindAddress : `${snapshot.bindAddress}:${snapshot.port}`;
}
export function shortTypeName(type) {
  if (!type) return '-';
  const normalized = type.split('$')[0];
  return normalized.slice(normalized.lastIndexOf('.') + 1);
}
export function durationToMs(duration) {
  if (typeof duration === 'number') return duration;
  if (duration && typeof duration === 'object') {
    if (typeof duration.seconds === 'number') return duration.seconds * 1000 + Math.floor((duration.nanos || 0) / 1000000);
    if (typeof duration.millis === 'number') return duration.millis;
  }
  if (typeof duration === 'string') {
    const match = duration.match(/^PT(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?$/i);
    if (match) return Math.round((Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0)) * 1000);
    const millis = Number(duration);
    if (Number.isFinite(millis)) return millis;
  }
  return 2000;
}
export function defaultLanguageForEngine(engineId) {
  return SCRIPT_LANGUAGE_OPTIONS.find(item => item.engine === engineId)?.value || 'javascript';
}
export function configureScriptEditor(editor, monaco) {
  const moduleSuggestions = [{
    label: "import iot",
    detail: "IoT facade module",
    insertText: "import { iot } from 'iot';",
    kind: monaco.languages.CompletionItemKind.Module
  }, {
    label: "import iot.device",
    detail: "设备上下文与认证动作",
    insertText: "import { device } from 'iot.device';",
    kind: monaco.languages.CompletionItemKind.Module
  }, {
    label: "import iot.route",
    detail: "设备路由动作",
    insertText: "import { route } from 'iot.route';",
    kind: monaco.languages.CompletionItemKind.Module
  }, {
    label: "import iot.message",
    detail: "消息投递动作",
    insertText: "import { message } from 'iot.message';",
    kind: monaco.languages.CompletionItemKind.Module
  }, {
    label: "import iot.command",
    detail: "设备命令动作",
    insertText: "import { command } from 'iot.command';",
    kind: monaco.languages.CompletionItemKind.Module
  }];
  const symbols = [{
    label: "input",
    detail: "当前事件输入",
    insertText: "input",
    kind: monaco.languages.CompletionItemKind.Variable
  }, {
    label: "attributes",
    detail: "执行上下文属性",
    insertText: "attributes",
    kind: monaco.languages.CompletionItemKind.Variable
  }, {
    label: "route.bind",
    detail: "生成设备路由动作",
    insertText: "route.bind",
    kind: monaco.languages.CompletionItemKind.Method
  }, {
    label: "device.authenticate",
    detail: "生成设备认证动作",
    insertText: "device.authenticate",
    kind: monaco.languages.CompletionItemKind.Method
  }, {
    label: "message.publish",
    detail: "生成消息投递动作",
    insertText: "message.publish",
    kind: monaco.languages.CompletionItemKind.Method
  }, {
    label: "command.send",
    detail: "生成设备命令动作",
    insertText: "command.send",
    kind: monaco.languages.CompletionItemKind.Method
  }, {
    label: "actions",
    detail: "标准动作计划数组",
    insertText: "actions",
    kind: monaco.languages.CompletionItemKind.Property
  }];
  const actionSnippets = [{
    label: "route.bind action",
    detail: "标准动作 DSL",
    insertText: "{ actionId: 'route.bind', parameters: { productId: input.productId, deviceId: input.deviceId } }",
    kind: monaco.languages.CompletionItemKind.Snippet
  }, {
    label: "device.authenticate action",
    detail: "标准动作 DSL",
    insertText: "{ actionId: 'device.authenticate', parameters: { productId: input.productId, deviceId: input.deviceId } }",
    kind: monaco.languages.CompletionItemKind.Snippet
  }];
  const provider = monaco.languages.registerCompletionItemProvider(['javascript', 'typescript', 'java', 'python', 'groovy', 'plaintext'], {
    triggerCharacters: ['.', '/', "'", '"'],
    provideCompletionItems(model, position) {
      const line = model.getLineContent(position.lineNumber).slice(0, position.column - 1);
      const suggestions = line.includes('import') || line.endsWith("'") || line.endsWith('"') ? moduleSuggestions : [...symbols, ...actionSnippets];
      return {
        suggestions: suggestions.map(item => ({
          ...item,
          range: undefined
        }))
      };
    }
  });
  editor.onDidDispose(() => provider.dispose());
}
