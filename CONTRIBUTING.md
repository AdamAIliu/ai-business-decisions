# Help improve a decision · 参与改进

A helpful issue can be four lines long. Which lesson, language or cell did you use? What assumption did you change? What did you expect? What happened instead? Use a fictional example. Leave real names, transactions, photographs, links to private systems and personal notes out of issues and pull requests.

指出具体课次、语言或单元格。写清你改了哪个条件，预计会发生什么，实际又怎样。只用虚构材料，切勿附上真实记录、同事姓名、私人链接、工作照片和学习备份。

## Editing the course · 编辑课程

1. Keep the same two-digit lesson number in `en/lessons` and `zh/lessons`. Compare the assumptions, currency, units and answer. Dialogue may differ. Each edition should sound natural when read aloud. 两个版本独立成文，保持课号、条件、金额与结论一致。
2. The reader takes the title, assignment, quiz and answer index from each edition’s `course.json`. Keep option order identical. Update the companion Markdown syllabus, worksheets and self-checks to match. If the text or worked answers change, refresh the corresponding book before releasing. 同步更新目录、作业纸、自测和出版用书稿。
3. Use a single H1, H2 headings, simple lists, bold text, pipe tables, quotes and native `details` blocks. Leave a blank line around the answer. The final horizontal rule separates GitHub navigation from lesson text. 末尾分隔线后的导航只用于仓库阅读。
4. Edit spreadsheets directly in `tools/`. Test both language tabs, check one changed assumption against a hand calculation and save with updated formula values. Keep `tools/catalog.json` in sync. 工作簿禁止附带宏、外部数据连接或真实业务数据。
5. Only contribute original work you can share under the [course license](LICENSE-CONTENT.md) or [software license](LICENSE), as applicable. 请确认你有权按对应协议分享所提交的内容。

## Check the first few minutes · 试走开场

Start on `#en/home` or `#zh/home`. Pick one of the three questions, write a fictional line and enter Lesson 1. It should appear in the first notes field. A preexisting note must survive another visit. In `#en/paths` try the pricing sequence (01, 05, 22) and switch languages halfway through. Test `#zh/currency` with the CAD example. An extra free take leaves CAD 88 under the second quote.

Keep each lesson’s opening blockquote directly below its title. The reader displays it as the introduction. The print edition uses the same opening. Check the figures and the outcome in both languages.

先试选材料和写回信，核对原有手记不会被改写。沿报价路线切换语言，最后下载加元副本检查结果。每课标题下的第一段引用在纸书和网页中都用作导入，不要把讲评里的结论写进去。

## Local build · 本地构建

Use Python 3.9 or later. The build uses only the standard library. Run from the repository root.

```sh
python3 build.py
python3 build.py --check
```

Open `index.html` locally. Try `#en/22` and `#zh/22`, switch languages, change the number of takes to 241 and check that the studio is 10 yuan short at the default price. Test a workbook download from `#en/tools`. The script rebuilds `index.html`, `books/reader.zip` and `tools/business-tools.zip`. Check the three reveals in `#en/huddle` and `#zh/huddle`. It does not typeset the books or edit the original spreadsheets.

在浏览器中打开根目录的 `index.html`，选第 22 课。把合成次数改为 241，按默认报价应差 10 元。切换语言，再下载一份工具。脚本生成离线网页和两份 ZIP。检查中英文 15 分钟小会的三处折叠内容。两册书需要另行排版，表格也单独维护。

For a meeting, keep each participant PDF in sync with its Markdown source. Print the host view to check that no answer or later update appears. Try finishing Lesson 10 on the management path, then reopen the reader. Resume should point to Lesson 11. Use a fresh browser profile for this check.

修改学员讲义时，同步更新文字稿和单页 PDF。打印主持人页面，检查没有泄露答案或后续线索。用全新的浏览器配置测试经理路线，完成第 10 课后重新打开，应能从第 11 课继续。

## Checking a release · 核对发布包

Run `python3 verify.py` on a clean release. It checks the offline build, references between exercises and the course index, both answer keys, workbook structure and the reviewed files listed in `books/edition.json`. It cannot evaluate a spreadsheet formula or judge a translation. Recalculate both tabs in a spreadsheet application after any formula change.

For a new print edition, use the opening, case text and assignment from the course files. End each lesson with the matching worksheet, field note and self-check. Review both PDFs and their page maps before recording new SHA-256 values in the inventory. During drafting, use `python3 build.py --check` to test the reader independently.

在解压后的发行目录运行 `python3 verify.py`。程序核对离线构建、作业和题库、工作簿结构及 `books/edition.json` 所列文件与审阅版是否相同。改公式后还要用表格软件分别重算两页。校订期间可单独运行 `python3 build.py --check`。

重排教材时，沿用两种语言各自的场景、正文和任务。每课末页收录对应的作业、方法和自测。通读两册、核对目录与页码后再更新清单中的 SHA-256 值。
