# Week 7 lesson fixes: sources re-read 2026-12-02

Research-first record for the High item in the Weeks 6 to 10 part of the 2026-12-02 lesson-fix list. Sources were read on 2026-12-02 over public, unauthenticated HTTP. Nothing was planned or applied.

## A replacement the AWS provider can produce (d1 evidence activity, applied)

- The AWS provider's `aws_db_instance` schema, in `internal/service/rds/instance.go` on the main branch, defines `storage_encrypted` as `Type: schema.TypeBool, Optional: true, ForceNew: true`, and `engine_version` as `Type: schema.TypeString, Optional: true, Computed: true` with no `ForceNew`. None of the resource's `CustomizeDiff` functions forces replacement on `engine_version`; the update path sends engine version changes through ModifyDBInstance. Source: [terraform-provider-aws, internal/service/rds/instance.go](https://raw.githubusercontent.com/hashicorp/terraform-provider-aws/main/internal/service/rds/instance.go), accessed 2026-12-02. This is the main branch, not a tagged release.
- Lesson change: the "What justifies stopping before apply?" plan action line now shows `storage_encrypted: false -> true` under `-/+ resource "aws_db_instance" "ledger" (forces replacement)`, replacing `engine_version: "14.9" -> "16.2"`, which the provider plans as an in-place update. The AI review note now reads "routine encryption setting, low risk." The intro ("one immutable argument changed"), claim, plan summary and verdicts are unchanged.
- Generated output: the static fallback in `weeks/w07/w07d1.html` lists each artifact's label and verdict but not its body, so `render-week-static-fallbacks.js --write` reports 0 files changed; the change is in the shared lesson data that the route renders.

# Medium items (second pass, 2026-12-02)

## S3 backend locking mechanics (d1 section 3, applied)

- S3 backend page: "State locking is an opt-in feature of the S3 backend." `use_lockfile` is "(Optional) Whether to use a lockfile for locking the state file. Defaults to `false`." "DynamoDB-based locking is deprecated and will be removed in a future minor version." Source: [Backend Type: s3](https://developer.hashicorp.com/terraform/language/backend/s3), checked 2026-12-02.
- State locking page: "If state locking fails, Terraform does not continue." Source: [State: Locking](https://developer.hashicorp.com/terraform/language/state/locking), checked 2026-12-02.
- Lesson change: one sentence added after "how recovery is tested" in "Treat state as production data" with those three facts.

## Plan artifact access and required reviewers (d4 section "Put deterministic checks first", applied)

- GitHub Docs: "People who are signed into GitHub and have read access to a repository can download workflow artifacts." Source: [Downloading workflow artifacts](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/download-workflow-artifacts), checked 2026-12-02.
- GitHub Docs: "If you are on a GitHub Free, GitHub Pro, or GitHub Team plan, required reviewers are only available for public repositories." Source: [Deployments and environments](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments), checked 2026-12-02.
- Lesson change: "the resulting artifact is protected" replaced with: keep the plan file in access-controlled storage (artifacts are downloadable with repository read access), only its hash travels with the approval, and the plan limit on required reviewers.

## Lost handlers and unreachable hosts (d3 "Use handlers for change-triggered effects", applied)

- Ansible error handling: when a task fails on a host after a handler was notified, "by default the handler does *not* run on that host, which may leave the host in an unexpected state." With `force_handlers`, "certain errors could still prevent the handler from running, such as a host becoming unreachable." An unreachable host is marked "UNREACHABLE" and removed "from the list of active hosts for the run." Source: [Error handling in playbooks](https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_error_handling.html), checked 2026-12-02.
- Lesson change: two sentences added naming both cases and "Check the recap per host."

## Destroy exclusions (d5 "Rehearse teardown and rebuild on paper", applied)

- Terraform `removed` block: "Set `destroy` to `false` to remove the resource from state without destroying the actual resource." Source: [removed block reference](https://developer.hashicorp.com/terraform/language/block/removed), checked 2026-12-02.
- Terraform lifecycle: with `prevent_destroy`, Terraform "rejects plans that would destroy the infrastructure object associated with the resource and returns an error." Source: [lifecycle meta-argument](https://developer.hashicorp.com/terraform/language/meta-arguments/lifecycle), checked 2026-12-02.
- Lesson change: one mechanism sentence added (removed block with `destroy = false`, import block in a separate data root; `prevent_destroy` alone fails the whole plan).

## Binding approval to the plan and serializing state (d4 "Constrain CI identity and permissions", applied)

- GitHub concurrency: "By default, any existing `pending` job or workflow in the same concurrency group will be canceled"; with `queue: max`, "Up to 100 jobs or workflow runs can be `pending` in the concurrency group." Source: [Control the concurrency of workflows and jobs](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency), checked 2026-12-02.
- Environment required reviewers gate a job referencing the environment, not a file (same deployments page as above). The plan-hash check in the apply job is the lesson's design, not a vendor feature.
- Lesson change: two sentences added (apply job recomputes and compares the plan hash; per-state concurrency group with the default-cancel and `queue: max` behaviour).

## Drift rule modelling and adoption (d2 "Read drift as evidence, not blame", applied in part)

- AWS provider `aws_security_group` docs: "Avoid using the `ingress` and `egress` arguments of the `aws_security_group` resource to configure in-line rules"; use `aws_vpc_security_group_ingress_rule` / `_egress_rule` instead; mixing the two "may cause rule conflicts, perpetual differences, and result in rules being overwritten." Source: [security_group docs, main branch](https://raw.githubusercontent.com/hashicorp/terraform-provider-aws/main/website/docs/r/security_group.html.markdown), checked 2026-12-02.
- `aws_vpc_security_group_ingress_rule` docs: import block supported (Terraform v1.5.0+) using the `security_group_rule_id` (`sgr-...`). Source: [vpc_security_group_ingress_rule docs, main branch](https://raw.githubusercontent.com/hashicorp/terraform-provider-aws/main/website/docs/r/vpc_security_group_ingress_rule.html.markdown), checked 2026-12-02.
- Lesson change: the section now states the scenario models rules as separate rule resources (normal plan proposes no action; refresh-only still reports the rule) and names adoption by rule resource plus import block.
- Not applied: the reviewer's claim that with inline `ingress` a normal plan proposes removing the rule. The provider docs read today do not state it directly (they say only that removing the arguments does not destroy managed rules), so the lesson does not teach the inline case.

## Low pass (2026-12-02)

Sources read 2026-12-02 over public HTTP.

### Applying a saved plan is the approval (d1 and d4, applied)

- Terraform `apply` command, saved plan mode: "Terraform performs the operations in the saved plan without prompting you for confirmation"; `-auto-approve` is ignored with a saved plan file because "Terraform interprets the act of passing the plan file as the approval." Source: [terraform apply](https://developer.hashicorp.com/terraform/cli/commands/apply), checked 2026-12-02.

### prevent_destroy and -detailed-exitcode (d1, applied)

- `-detailed-exitcode`: "0 = Succeeded with empty diff (no changes)", "1 = Error", "2 = Succeeded with non-empty diff (changes present)". Source: [terraform plan](https://developer.hashicorp.com/terraform/cli/commands/plan), checked 2026-12-02.
- `prevent_destroy`: "Terraform rejects plans that would destroy the infrastructure object associated with the resource and returns an error." Source: [The lifecycle meta-argument](https://developer.hashicorp.com/terraform/language/meta-arguments/lifecycle), checked 2026-12-02.

### Check mode and the drill's shell task (d3 optional depth, applied)

- ansible.builtin.shell: check_mode "Support: partial"; the command itself "is arbitrary and cannot be subject to the check mode semantics", with `creates`/`removes` "as a workaround"; where not supported "the action will be skipped". Source: [ansible.builtin.shell module](https://docs.ansible.com/ansible/latest/collections/ansible/builtin/shell_module.html), checked 2026-12-02.

### Why pull_request_target leaked (d4 fault practice feedback, applied)

- GitHub: a `pull_request_target` job receives "the base repository's `GITHUB_TOKEN` and access to repository and organization secrets"; fork `pull_request` runs get a read-only `GITHUB_TOKEN` and other secrets are withheld. Sources: [Securely using pull_request_target](https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target) and [Events that trigger workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows) ("With the exception of `GITHUB_TOKEN`, secrets are not passed to the runner when a workflow is triggered from a forked repository"), checked 2026-12-02.

### Internal consistency (no external claim)

- d5 check 1 answer now reads "Project 1, handed over in Week 6: ...".

### Skipped

- d2 narrowed-refresh caveat and OpenTofu/HCP Terraform landscape line: the `-minimal-refresh` claim is unverified and keeping or dropping the landscape scope is a scope call.
- d5/W6 d5 duplicated single-cloud fallback: a teaching call on which day owns the fallback.

### Follow-up after the Low-pass check (2026-12-02)
- W7 d1: prevent_destroy only protects while the resource block remains in configuration; removing the block removes the protection (HashiCorp lifecycle meta-argument docs, https://developer.hashicorp.com/terraform/language/meta-arguments/lifecycle, checked 2026-12-02). Wording added.
