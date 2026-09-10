export const SCRIPT_LANGUAGE_OPTIONS = [{
  value: 'javascript',
  label: 'JavaScript',
  engine: 'graalvm'
}, {
  value: 'python',
  label: 'Python',
  engine: null
}, {
  value: 'java',
  label: 'Java',
  engine: null
}, {
  value: 'groovy',
  label: 'Groovy',
  engine: 'groovy'
}, {
  value: 'aviator',
  label: 'Aviator',
  engine: 'aviator'
}];
export const ORCHESTRATION_CATEGORIES = [['ingress', '接入方式'], ['handshake', '握手'], ['authentication', '鉴权'], ['protocol', '协议解析'], ['dispatch', '协议分发'], ['script', '脚本']];
