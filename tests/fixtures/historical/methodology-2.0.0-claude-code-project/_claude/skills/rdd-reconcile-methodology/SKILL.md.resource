---
name: rdd-reconcile-methodology
description: Review and normalize the project-owned Product Methodology against the RDD Core and governing documents, with optional Product Owner instructions to add or revise obligations.
---

# Reconcile Product Methodology

Maintain the project's Product Methodology in one direction, from the RDD Core to the Product Methodology. Use `/rdd-reconcile-methodology` to review and normalize the existing document or supply Product Owner instructions for new or revised obligations. This operation is independent of Story and version state.

## 1. Load Governing Context

Read the current [Project Constitution](../../../AGENTS.md), [RDD Core](../../../DEVELOPMENT_METHODOLOGY.md), [Testing Governance](../../../TEST_METHODOLOGY.md), and [Product Methodology](../../../PRODUCT_METHODOLOGY.md) at the repository root. Read other governing references only to resolve a specific applicability question or conflict. The constitution, RDD Core and Testing Governance are read-only inputs.

## 2. Audit and Normalize

- Identify equivalent requirements, restatements of governing rules, incompatible or contradictory obligations, and obsolete or superseded text. Check for ambiguous scope, unclear activation, missing actions or checkpoints, and missing verification or completion criteria. Look for history, unnecessary detail and references that cause avoidable context loading.
- A product fact describes verified product behavior or knowledge and belongs in Fundamental Knowledge. A product obligation directs a development action or check under defined conditions. Reference an existing canonical fact where the reference preserves meaning. Flag unique facts that need a separate knowledge update and preserve them until they can be accounted for.
- Consolidate equivalent obligations, retain stable identifiers or references where needed, and replace redundant restatements with authoritative references. Clarify structure, scope, actions and verification only where the existing approved meaning is clear. Preserve intent, applicability, activation and enforcement strength. Remove obsolete editorial material only when it carries no unique approved obligation or necessary context.
- Apply explicitly authorized Product Owner instructions when they are specific and compatible with the governing documents. Leave an already normalized document unchanged. An empty obligations section is valid.

## 3. Escalate Material Decisions

- Require explicit Product Owner approval to add an obligation, remove a unique approved obligation, materially change meaning, scope or enforcement, activate or deactivate an obligation, choose between conflicting product obligations, or otherwise change product policy. An explicit instruction can authorize the specific decision in the same invocation. Preserve the terms of previously approved future triggers and use the RDD Core's activation rules when assessing them.
- For an incompatible obligation, identify the governing rule and explain the conflict. Propose a compatible reformulation that preserves the intent where possible. The governing rule takes precedence while the decision is pending. Preserve the unresolved text and report the specific decision needed. Continue any independent editorial normalization within scope.

## 4. Execution Boundaries

- Edit only the root `PRODUCT_METHODOLOGY.md`. All other files are read-only, including governing documents, other Skills, Fundamental Knowledge, Story artifacts, version registries, application source, test implementation, infrastructure and configuration.
- Do not create a Story or invoke other development Skills automatically. Do not execute tests, builds, deployments or workflows. Do not commit or push.
- Before reporting, check that edits are limited to the Product Methodology and preserve all approved intent except where an explicit, compatible policy decision authorizes a change.

## 5. Report

Report the changes applied, duplicate or redundant rules consolidated, and explicitly authorized obligations incorporated. Identify conflicts, governing rules, proposed resolutions, material decisions awaiting Product Owner approval, and any other unresolved items. Confirm that the governing documents were preserved. If no changes were needed, say so.
