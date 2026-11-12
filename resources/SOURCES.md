# 外部词书来源

下载日期：2026-11-11。来源项目：[Qwerty Learner](https://github.com/RealKai42/qwerty-learner)。

| 词书 | 原始文件（public/dicts） | 原始条数 | 去重导入条数 |
| --- | --- | ---: | ---: |
| 大学英语四级 | CET4_T.json | 2607 | 2607 |
| 考研英语 | KaoYan_3_T.json | 3728 | 3727 |
| 雅思 IELTS | IELTS_3_T.json | 3575 | 3575 |

原始文件保存在 `sources/`；标准 JSON 导入文件保存在 `decks/`。`decks/manifest.json` 记录下载 URL、原文件 SHA-256 和条数，便于核对下载完整性。

转换脚本 `scripts/prepare-books.mjs` 将 `name` 转为 `word`、`trans` 合并为 `meaning`，优先使用 `ukphone`，否则使用 `usphone`。单词忽略大小写去重；考研词书去掉一条重复词。上游无例句，因此 `example` 留空，不生成或伪造例句。这些是上游收录的考试词表，并非官方考试范围的完整性承诺。

保留上游 GPL-3.0 许可证原文 `sources/LICENSE.qwerty-learner` 和上游 README `sources/README.upstream.md`。上游 README 明确将字典数据来源归于 [kajweb/dict](https://github.com/kajweb/dict)。第三方词书的来源及许可独立于本应用代码；项目的 MIT 标识不将这些词书重新授权为 MIT。

应用只读取随项目保存的本地数据，运行时不连接上述网址。构建时将转换后的三本词书打入主进程，首次启动或旧版本升级时按稳定 ID 添加，已有词书及学习记录不覆盖；删除的生词不会因重启被重新灌入。
