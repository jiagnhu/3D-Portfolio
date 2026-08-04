# 站台入口电影感原型 V1

## 定位

该版本是基于用户提供的实现提示词制作的独立、可运行 WebGL 原型，用来确认“从末世站台进入列车”的首页构图与技术可行性。它没有接入正式入口，也没有覆盖此前的可行版与复古版。

- 访问地址：`/station-entry-cinematic-prototype.html`
- LOW 档直达：`/station-entry-cinematic-prototype.html?quality=LOW`
- 实现目录：`src/design/station-entry-cinematic-prototype/`
- 入口文件：`station-entry-cinematic-prototype.html`

## 实际技术边界

- 使用现有 React、React Three Fiber、Three.js 和 `@react-three/postprocessing` 依赖。
- 未引入 Blender、GLB、GLTF 或外部复杂模型。
- 站台、列车、轨道、穹顶、道具和内舱全部由 `BoxGeometry`、`PlaneGeometry`、`CylinderGeometry`、`TubeGeometry` 等基础几何体组合。
- 拱梁、立柱、玻璃顶棚、枕木和灯具使用 `InstancedMesh`。
- 混凝土、砖墙、钢材、锈蚀金属、列车漆、氧化铜、木材、皮革和脏玻璃贴图由浏览器端确定性 Canvas 程序生成，不依赖受限视觉资产。
- 材质包含 Color、Normal、Roughness、AO、Metalness 通道；海报、站牌、编号和时钟使用程序化图层。

## 场景组成

- 左侧老旧砖墙、管道、海报、电气箱、长椅与行李。
- 向远处重复延伸的钢制拱梁、破损玻璃天窗和吊灯。
- 湿润水泥站台、局部水渍、双轨、重复枕木和冷雾隧道。
- 右侧基础几何体老旧列车、暖色发光窗、车号、尾灯、底盘和可开门。
- 大型机械时钟、`WAYSTATION 07` 站牌、`TRACK 01` 标识与红色信号灯。
- 低频灯光波动、列车轻微震动、灰尘、蒸汽、时钟秒针和缓慢信号脉冲。
- 点击“登上列车”或按 Enter 后，镜头沿固定路径穿过门洞进入空心列车壳体；按 Escape 返回站台。

## 性能分级

| 功能 | HIGH | MEDIUM | LOW |
| --- | --- | --- | --- |
| 阴影 | 开 | 开 | 关 |
| 水渍反射层 | 开 | 开 | 关 |
| 灰尘粒子 | 110 | 52 | 0 |
| 蒸汽 | 开 | 开 | 关 |
| 动态顶灯 | 4 | 3 | 2 |
| Bloom | 开 | 关 | 关 |
| DPR 上限 | 1.6 | 1.35 | 1 |

窄屏与 `prefers-reduced-motion` 环境默认选择 LOW 档。原型右上角可在 HIGH 与 LOW 之间即时切换。

## 验收记录

- 定向结构测试覆盖独立入口、几何体约束、PBR 通道、LOW 档关闭项、场景系统和空心列车壳体。
- Playwright 已在 1440×900 HIGH 桌面画幅、390×844 LOW 移动画幅和完整登车终点下实机渲染。
- 当前唯一控制台错误是原项目已有的 `/favicon.ico` 404，不来自该原型。

## 影响与回滚

所有新增代码都位于独立设计目录、独立 HTML 入口、独立测试与本说明文件中。当前正式首页、既有 3D 长廊和之前两个站台概念版本均未修改。若放弃本版本，可整体移除上述独立入口、目录、测试和三张归档图，不涉及正式业务回滚。

## 归档图

- `station-entry-cinematic-v1-desktop.png`
- `station-entry-cinematic-v1-mobile.png`
- `station-entry-cinematic-v1-boarded.png`

