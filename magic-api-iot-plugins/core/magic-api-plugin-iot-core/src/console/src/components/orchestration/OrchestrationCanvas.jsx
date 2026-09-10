import React, { useEffect, useRef } from 'react';
import { Graph } from '@antv/x6';
import { ORCHESTRATION_CATEGORIES } from '../../constants';
export default function OrchestrationCanvas({
  definition,
  onChange,
  onSelectNode
}) {
  const containerRef = useRef(null);
  const graphRef = useRef(null);
  const syncingRef = useRef(false);
  const definitionRef = useRef(definition);
  definitionRef.current = definition;
  useEffect(() => {
    if (!containerRef.current) return undefined;
    const graph = new Graph({
      container: containerRef.current,
      grid: {
        visible: true,
        size: 10,
        type: 'doubleMesh',
        args: [{
          color: '#e8eeee',
          thickness: 1
        }, {
          color: '#f5f8f8',
          thickness: 1,
          factor: 5
        }]
      },
      panning: true,
      mousewheel: {
        enabled: true,
        modifiers: ['ctrl', 'meta']
      },
      connecting: {
        allowBlank: false,
        allowLoop: false,
        highlight: true,
        snap: true,
        connector: 'rounded',
        connectionPoint: 'anchor',
        router: 'manhattan'
      },
      selecting: {
        enabled: true,
        multiple: true,
        rubberband: true
      },
      interacting: {
        edgeLabelMovable: false
      }
    });
    graphRef.current = graph;
    const color = {
      ingress: '#0f766e',
      handshake: '#2563eb',
      authentication: '#7c3aed',
      protocol: '#d97706',
      dispatch: '#dc2626',
      script: '#475569'
    };
    const positions = {};
    (definition.nodes || []).forEach((node, index) => {
      const lane = ORCHESTRATION_CATEGORIES.findIndex(item => item[0] === node.category);
      const sameLane = (definition.nodes || []).slice(0, index).filter(item => item.category === node.category).length;
      positions[node.id] = graph.addNode({
        id: node.id,
        data: {
          orchestrationNode: node
        },
        shape: 'rect',
        x: 30 + sameLane * 190,
        y: 25 + lane * 96,
        width: 168,
        height: 58,
        attrs: {
          body: {
            fill: '#fff',
            stroke: color[node.category] || '#0f766e',
            strokeWidth: 2,
            rx: 6,
            ry: 6
          },
          label: {
            text: node.name || node.pluginId,
            fill: '#102a2e',
            fontSize: 12,
            fontWeight: 600
          }
        },
        ports: {
          groups: {
            left: {
              position: 'left',
              attrs: {
                circle: {
                  r: 4,
                  magnet: true,
                  stroke: color[node.category] || '#0f766e',
                  fill: '#fff'
                }
              }
            },
            right: {
              position: 'right',
              attrs: {
                circle: {
                  r: 4,
                  magnet: true,
                  stroke: color[node.category] || '#0f766e',
                  fill: '#fff'
                }
              }
            }
          },
          items: [{
            group: 'left',
            id: 'in'
          }, {
            group: 'right',
            id: 'out'
          }]
        }
      });
    });
    (definition.edges || []).forEach(edge => {
      if (positions[edge.from] && positions[edge.to]) graph.addEdge({
        source: {
          cell: edge.from,
          port: 'out'
        },
        target: {
          cell: edge.to,
          port: 'in'
        },
        attrs: {
          line: {
            stroke: '#5d7d80',
            strokeWidth: 2,
            targetMarker: {
              name: 'block',
              width: 8,
              height: 6
            }
          }
        }
      });
    });
    const emit = () => {
      if (syncingRef.current) return;
      const current = definitionRef.current;
      const nodes = graph.getNodes().map(node => {
        const original = (current.nodes || []).find(item => item.id === node.id) || node.getData()?.orchestrationNode;
        if (!original) return null;
        return {
          ...original,
          id: node.id,
          name: original.name || original.pluginId,
          config: original.config || {},
          enabled: original.enabled !== false
        };
      }).filter(Boolean);
      const edges = graph.getEdges().map(edge => ({
        from: edge.getSourceCellId(),
        to: edge.getTargetCellId()
      })).filter(edge => edge.from && edge.to);
      onChange({
        ...current,
        nodes,
        edges
      });
    };
    graph.on('edge:connected', emit);
    graph.on('node:removed', emit);
    graph.on('node:moved', emit);
    graph.on('node:click', ({
      node
    }) => onSelectNode?.(node.id));
    return () => {
      graph.dispose();
      graphRef.current = null;
    };
  }, [definition.id, onSelectNode]);
  useEffect(() => {
    const graph = graphRef.current;
    if (!graph) return;
    syncingRef.current = true;
    graph.batchUpdate(() => {
      const expected = new Set((definition.nodes || []).map(node => node.id));
      graph.getNodes().filter(node => !expected.has(node.id)).forEach(node => graph.removeNode(node));
      (definition.nodes || []).forEach((node, index) => {
        const existing = graph.getCellById(node.id);
        if (existing) {
          existing.setData({
            orchestrationNode: node
          }, {
            overwrite: true
          });
          existing.attr('label/text', `${node.name || node.pluginId}\n${node.pluginId}`);
        } else {
          graph.addNode({
            id: node.id,
            data: {
              orchestrationNode: node
            },
            shape: 'rect',
            x: 30 + index % 3 * 190,
            y: 25 + Math.max(0, ORCHESTRATION_CATEGORIES.findIndex(item => item[0] === node.category)) * 96,
            width: 168,
            height: 58,
            attrs: {
              body: {
                fill: '#fff',
                stroke: '#0f766e',
                strokeWidth: 2,
                rx: 6,
                ry: 6
              },
              label: {
                text: `${node.name || node.pluginId}\n${node.pluginId}`,
                fill: '#102a2e',
                fontSize: 12,
                fontWeight: 600
              }
            },
            ports: {
              groups: {
                left: {
                  position: 'left',
                  attrs: {
                    circle: {
                      r: 4,
                      magnet: true,
                      stroke: '#0f766e',
                      fill: '#fff'
                    }
                  }
                },
                right: {
                  position: 'right',
                  attrs: {
                    circle: {
                      r: 4,
                      magnet: true,
                      stroke: '#0f766e',
                      fill: '#fff'
                    }
                  }
                }
              },
              items: [{
                group: 'left',
                id: 'in'
              }, {
                group: 'right',
                id: 'out'
              }]
            }
          });
        }
      });
      graph.getEdges().forEach(edge => graph.removeEdge(edge));
      const ids = new Set((definition.nodes || []).map(node => node.id));
      (definition.edges || []).filter(edge => ids.has(edge.from) && ids.has(edge.to)).forEach(edge => graph.addEdge({
        source: {
          cell: edge.from,
          port: 'out'
        },
        target: {
          cell: edge.to,
          port: 'in'
        },
        attrs: {
          line: {
            stroke: '#5d7d80',
            strokeWidth: 2,
            targetMarker: {
              name: 'block',
              width: 8,
              height: 6
            }
          }
        }
      }));
    });
    syncingRef.current = false;
  }, [definition.nodes, definition.edges]);
  return <div ref={containerRef} className="orchestration-canvas" />;
}
