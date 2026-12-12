# LiveOS development guardrails

- Incremental spending budget is zero unless the owner explicitly approves a specific expense in advance.
- Use existing subscription allowance, free/local tools and deterministic mocks. Never purchase credits, enable billing or auto-recharge, provision paid infrastructure, or introduce metered APIs without approval.
- Never request, create, expose, log or commit credentials, API keys, PATs, personal records or private exports. Check staged changes before publishing. Use placeholders for documentation.
- Preserve existing work; use reviewable feature branches, do not force push or merge without the required review and regression checks.
- Apps are tools. Devices are extensions. States come first. Minimize friction and keep the current plain HTML/CSS/JS stack unless evidence justifies migration.
- Report actual tests and known limitations. Do not claim unexecuted tests passed. AI and real device control are deferred.
