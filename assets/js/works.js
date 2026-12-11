/*
 * 作品清单。在这里增删作品，页面「作品库」会自动更新，点开后在页面内直接查看。
 *
 * 每一条的字段：
 *   id      英文短名，唯一。案例里的「打开可交互原型」按钮用它找到作品（data-open-work="id"）
 *   type    "html"  本地交互原型：把 HTML 文件放进 works/ 文件夹，src 写相对路径
 *           "link"  在线链接：src 写 https 地址。部分网站禁止被嵌入，查看器会提示并提供「新窗口打开」
 *           "image" 图片：src 写图片路径
 *   title   标题
 *   desc    一句话说明
 *   cover   封面图路径（可省略，省略时显示占位）
 *   size    默认预览尺寸："phone" 手机框，"full" 铺满（可省略，默认 full）
 *   note    查看器底部的说明文字（可省略）
 */
window.WORKS = [
  {
    id: "trail-record",
    type: "html",
    title: "徒步记录详情页 · 可交互原型",
    desc: "拖动地图、滚动时间轴、生成 AI 文案，都可以直接操作。",
    src: "https://my.feishu.cn/page/Lo7CmtCW4dIR8naq5ogcDDGBnch",
    cover: "assets/img/trail/overview.jpg",
    size: "phone",
    note: "交互原型使用示例数据。照片来自 Wikimedia Commons，署名见原型目录内的 CREDITS.md。"
  },
  {
    id: "trail-match",
    type: "image",
    title: "照片与手表录音匹配结果",
    desc: "轨迹、照片、录音三条时间线对齐。",
    src: "assets/img/trail/match-result.jpg",
    cover: "assets/img/trail/match-result.jpg"
  },
  {
    id: "trail-dirs",
    type: "image",
    title: "徒步记录 · 三个设计方向",
    desc: "方向 B 山行手帐（最终采用的结构）。",
    src: "assets/img/trail/dir-2.jpg",
    cover: "assets/img/trail/dir-2.jpg"
  }
];
