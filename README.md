# AI 论文与投稿指南

面向 AI 方向的会议、期刊、投稿日历与研究指南。站点使用静态 HTML、CSS 和 JavaScript，双击 `index.html` 即可预览。

[查看 GitHub Pages](https://lovecell0314.github.io/ai-paper-guide/)

## 使用

- 首页和各指南顶部支持站内查找，也可按 `Ctrl+K` 或 `⌘K`。
- 首页可按方向浏览未来 30 天已核实的截稿。会议目录支持勾选并比较 2–3 个候选。
- 会议目录、术语表与投稿日历可筛选、重置，并在通过网站访问时分享当前筛选链接。
- 投稿日历提供月历和列表视图。按北京时间在月历中定位日期，展开投稿记录可查看原始时区与官方来源，导出未来节点为 `.ics`。收藏保存在当前浏览器。
- 投稿前清单支持勾选、显示进度与重置，进度保存在当前浏览器。

## 维护数据

| 文件 | 内容 |
|---|---|
| `assets/js/catalog.js` | 52 条会议与 4 本期刊。按 [CCF 第七版正式目录](https://www.ccf.org.cn/Academic_Evaluation/By_category/2026-03-31/870181.shtml) 核对会议等级。`id` 用于链接、收藏与日历关联。`aliases` 用于搜索。 |
| `assets/js/deadline-data.js` | 13 个会议的已核对或待确认记录。每条记录包含会议 `venue`、届次、赛道或轮次、来源链接和核验日期。 |
| `assets/js/main.js` | 菜单、检索、时间显示、收藏、ICS 导出和清单交互。 |

更新投稿日历时，从当届会议征稿页核对各节点。AoE 日期由 `aoe()` 记录为当天 23:59 UTC−12。其他时区记录 ISO 8601 时间及明确的偏移，页面据此转换成北京时间。按时间顺序填写节点。以 `pending()` 记录尚待核对的届次。会议等级直接读会议目录。

期刊影响因子需注明数据年并链接到可核对来源。中科院文献情报中心自 2026 年起停止发布期刊分区表，历史分区以所在单位采用的版本为准。

## 部署（无域名、免备案方案）

当前站点未绑定自有域名，因此不需要备案。以下两条路线互为备份。

### 方案 A：腾讯云 EdgeOne Pages

1. https://edgeone.ai/pages 注册登录
2. 创建项目 → 选「直接上传」，把 `site` 目录拖进去或打成 ZIP 上传
3. **加速区域选「全球（不含中国大陆）」** —— 这一档免 ICP 备案；选「中国大陆可用区」必须备案，没域名走不通
4. 得到默认域名 `xxx.edgeone.app`

### 方案 B：GitHub Pages（推荐，含自动部署）

从仓库根目录发布（`index.html` 必须在根目录，且要连同 `.github` 一起推送）。

1. 新建 **Public** 仓库，把 `site/` 全部内容推上去
2. Settings → Pages → **Source 选「GitHub Actions」**（不要选 Deploy from a branch）
3. 打开 Actions 标签页，等待 *Deploy to GitHub Pages* 变绿色对勾
4. 得到 `https://<用户名>.github.io/<仓库名>/`

推送后由 `.github/workflows/deploy.yml` 自动完成打包与发布，后续更新只需 `git push`。

> **注意**：`github.io` 在大陆为间歇性可达，不同运营商与时段差异较大，
> 因此这里适合作为**源码仓库与备用链接**，不宜作为唯一访问入口。

### 命令行部署

```bash
npm install -g edgeone
edgeone login
edgeone pages deploy . -n ai-paper-guide
```

## 作者信息

- 姓名：赖七
- 院校：佛山大学
- 专业：软件工程
- 邮箱：2112671075@stu.fosu.edu.cn

## 发布前检查

核对首页与各指南入口、投稿日历的官方网站和时区、筛选链接、手机布局，以及 `/ai-paper-guide/` 子路径下的 404 返回链接。
