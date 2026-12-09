# Repository instructions

- Preserve existing uncommitted work.
- Publish code changes to the GitHub source repository, then verify the Sync to Gitee workflow succeeds and both repositories have matching branch/tag hashes.
- GitHub: https://github.com/907609732/lingtu-order-export
- Gitee: https://gitee.com/chen-yuecai/lingtu-order-export

## 文档位置

- 本仓库不再保存内部文档：需求、验收记录、逆向比对、开发计划一律写入私有仓库
  https://github.com/907609732/LTTLT-order-export-docs（private）。不要在本仓库新建 `docs/`。
- 面向用户的说明只放在 `README.md` 与 `website/`；README 使用的截图在 `website/assets/screenshots/`。
- 私有文档仓库与本仓库无自动同步，不要把它设为 submodule 或反向引用主仓的内部内容。

## 镜像同步

- 同步使用 `--force --prune`：历史重写后 Gitee 必须接受非快进更新，且 GitHub 上已删除的分支/标签要在 Gitee 一并删除。不要为迁就旧历史去掉这两个参数。
- 需要在主仓重写历史（清理误提交内容）时，先 `git bundle create` 备份并导出 tag 列表，再统一重写所有分支与标签后强推。
- 同步失败或缺少凭据时，明确报告未同步的一侧。除镜像同步外，不要用 force-push 覆盖他人的提交。

## 不得提交

- 凭据、SSH 私钥、本机账号数据、订单、生成的运行时文件。
- `server/.wrangler/`、`.research/`、`.test-output/`、`node_modules/`、`out/`、`release/` 已在 `.gitignore` 中，不要用 `-f` 强加。
