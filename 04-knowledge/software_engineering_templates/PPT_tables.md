# AISEP Template Library - PPT Tables

## A. Generic SE Lifecycle Templates

| Template | Scenario | Key ambiguities | Main outputs |
|---|---|---|---|
| Waterfall / Sequential Template | For projects with stable requirements, strong documentation needs, and formal approvals before build starts. | requirements are incomplete, approval owner unclear, change process unknown | requirements.md, design.md |
| Iterative Development Template | For projects where the target is clear but details need repeated refinement through working increments. | iteration size unclear, feedback owner unknown, done criteria missing | iteration_plan.md, increment_artifacts |
| Incremental Delivery Template | For systems that can be delivered module by module, with usable value after each increment. | increment boundary unclear, dependency order unknown, release criteria missing | increment_backlog.md, release_note.md |
| Agile / Scrum Template | For product-oriented teams that manage work through backlog, sprint planning, review, and retrospective cycles. | product owner unclear, backlog priority missing, sprint cadence unknown | product_backlog.md, sprint_plan.md |
| V-Model Template | For high-assurance work where every requirement/design level must map to a verification level. | requirement-test trace missing, verification level unclear, acceptance owner unknown | traceability_matrix.md, test_plan.md |
| Prototype / PoC Template | For demos, research prototypes, feasibility tests, and early validation before committing to production scope. | success metric unclear, demo vs production target unclear, baseline missing | prototype, evaluation_report.md |
| Maintenance / Evolution Template | For changes to an existing system, including bug fixes, enhancements, and small feature additions. | impact scope unknown, current behavior undocumented, test baseline missing | impact_analysis.md, patch |
| Acquisition / Supplier Template | For projects involving external vendors, purchased software, outsourcing, or supplier-delivered components. | supplier responsibility unclear, acceptance criteria missing, SLA missing | supplier_requirements.md, acceptance_report.md |

## B. Project-Type Templates

| Template | Scenario | Key ambiguities | Main outputs |
|---|---|---|---|
| Enterprise Workflow App Template | For internal approval, procurement, reimbursement, service request, and workflow-driven enterprise systems. | approval rule unknown, role permissions unclear, audit retention missing | requirements.md, workflow_state_machine.md |
| CRUD Admin System Template | For back-office admin panels, operational tools, and internal data management systems. | entity boundary unclear, field validation unknown, bulk operation missing | entity_schema.md, admin_ui_spec.md |
| API Service Template | For backend services, microservices, platform APIs, or integration endpoints. | client contract unknown, auth method unclear, error handling missing | openapi.yaml, service_architecture.md |
| Web Application Template | For browser-based SaaS, portals, internal tools, and full-stack web products. | UI flow unclear, responsive needs unknown, auth unknown | ux_flow.md, frontend_spec.md |
| Mobile App Template | For iOS, Android, or cross-platform applications with device constraints and app release process. | platform choice unclear, offline scope unknown, push need unknown | mobile_spec.md, api_sync_contract.md |
| Data Dashboard Template | For BI dashboards, operational metrics, executive reporting, and analytical views. | metric definition unclear, data source unknown, refresh cadence missing | metric_catalog.md, dashboard_spec.md |
| Data Pipeline Template | For ETL, data synchronization, batch jobs, streaming jobs, and data quality workflows. | source schema unknown, transformation rule missing, schedule unknown | pipeline_spec.md, data_quality_report.md |
| AI Agent Tool Template | For agent tools, MCP tools, automation capabilities, or agent-usable APIs. | tool side effect unclear, input schema missing, permission unknown | tool_contract.yaml, eval_cases.json |
| ML / AI Application Template | For software systems that include models, prediction, recommendation, classification, or AI workflows. | label definition missing, metric unknown, data quality unclear | model_card.md, eval_report.md |
| Legacy Migration Template | For moving old systems, databases, or workflows into a new platform or architecture. | legacy behavior unknown, dependency map missing, data quality unclear | inventory.md, migration_plan.md |
| Refactoring Template | For improving structure without changing externally visible behavior. | behavior baseline missing, test coverage weak, refactor boundary unclear | refactor_plan.md, test_baseline.md |
| Integration Project Template | For connecting ERP, CRM, SSO, payment, finance, messaging, or third-party APIs. | system owner unknown, contract unclear, auth method missing | integration_contract.md, mapping_table.md |
| Plugin / Extension Template | For IDE plugins, platform extensions, browser extensions, or extensibility modules. | extension point unclear, permission boundary unknown, packaging target missing | extension_spec.md, compatibility_report.md |
| CLI / Automation Script Template | For command-line tools, repeatable scripts, data utilities, and local automation. | input source unknown, destructive behavior unclear, idempotency missing | cli_spec.md, script |
| Infrastructure / DevOps Template | For CI/CD, environments, deployment automation, infrastructure setup, and operational delivery. | environment unknown, secret handling unclear, rollback missing | pipeline_spec.md, deployment_runbook.md |

## C. Phase-Specific Templates

| Template | Scenario | Key ambiguities | Main outputs |
|---|---|---|---|
| Requirement Engineering Template | For turning vague business goals into requirements, acceptance criteria, and open questions. | stakeholder unknown, scope unclear, quality requirements missing | requirements.md, acceptance_criteria.yaml |
| Stakeholder Analysis Template | For identifying users, decision makers, reviewers, operators, and affected parties. | decision owner unknown, reviewer missing, operator role unclear | stakeholder_map.md, raci.md |
| Domain Modeling Template | For defining the domain vocabulary, business objects, rules, and relationships. | entity boundary unclear, rule missing, state transition unknown | domain_model.md, business_rules.yaml |
| Architecture Design Template | For deciding system modules, interfaces, data/control flow, deployment boundaries, and constraints. | module boundary unclear, data ownership unknown, deployment target missing | architecture.md, adr.md |
| API Design Template | For specifying APIs before implementation. | endpoint ownership unknown, schema incomplete, auth missing | openapi.yaml, api_examples.md |
| Data Model Template | For defining persistent entities, schema, migrations, constraints, and data lifecycle. | entity field unknown, relationship unclear, retention missing | data_model.md, migration_plan.md |
| UI/UX Flow Template | For mapping user journeys, screens, states, error cases, and interaction behavior. | primary user unclear, screen flow unknown, edge states missing | user_flow.md, wireframe_notes.md |
| Task Breakdown Template | For turning requirements and architecture into executable task graph. | dependency unknown, owner missing, artifact unclear | task_graph.yaml, execution_plan.md |
| Implementation Plan Template | For planning coding work after task breakdown. | file ownership unknown, branch strategy missing, test scope unclear | implementation_plan.md, code_changes |
| Test Plan Template | For defining how the system will be verified. | requirement coverage missing, test data unknown, environment unknown | test_plan.md, test_cases.yaml |
| Release Plan Template | For preparing versioned release or deployment. | release owner unknown, rollback missing, environment unknown | release_plan.md, release_notes.md |
| Operation / Maintenance Template | For running and supporting software after delivery. | operator unknown, monitoring missing, SLA unknown | runbook.md, monitoring_plan.md |
| Retirement Template | For deprecating, replacing, or shutting down software systems. | data retention unknown, replacement unclear, user impact unknown | retirement_plan.md, data_export_report.md |

## D. Quality / Security / DevOps Templates

| Template | Scenario | Key ambiguities | Main outputs |
|---|---|---|---|
| Quality Attribute Template | For specifying quality requirements beyond functions. | quality attribute missing, measurement threshold unknown, stakeholder priority unclear | quality_attributes.yaml, quality_report.md |
| Security Review Template | For identifying security risks in design, code, dependencies, and operations. | asset unknown, permission boundary unclear, secret handling missing | security_review.md, threat_model.md |
| Secure SDLC Template | For adding security activities across the development lifecycle. | security requirement missing, security test missing, secure coding standard unknown | secure_sdlc_plan.md, security_test_report.md |
| Privacy / Data Protection Template | For systems processing personal, financial, employee, or otherwise sensitive data. | PII scope unknown, retention missing, access purpose unclear | data_protection.md, data_inventory.yaml |
| Compliance Gate Template | For projects requiring approvals, evidence, auditability, or regulated process control. | control owner missing, evidence format unknown, approval rule unclear | compliance_matrix.md, evidence_log.md |
| CI/CD Template | For automating build, test, package, deploy, and rollback. | environment unknown, artifact format missing, rollback unknown | pipeline.yaml, deployment_runbook.md |
| Observability Template | For defining logs, metrics, traces, dashboards, and alerts. | critical events unknown, metrics missing, alert owner unknown | observability_plan.md, dashboard_spec.md |
| Incident Response Template | For handling production failures, security incidents, and operational disruptions. | severity definition missing, owner unknown, escalation path missing | incident_runbook.md, postmortem_template.md |
| Performance Test Template | For validating latency, throughput, concurrency, and resource behavior. | load profile unknown, threshold missing, environment mismatch | performance_plan.md, benchmark_report.md |
| Reliability / SRE Template | For defining SLOs, error budgets, recovery behavior, and reliability controls. | SLO missing, failure mode unknown, backup strategy unclear | sre_plan.md, recovery_plan.md |
| Evaluation Metrics Template | For defining how project/process success will be measured. | baseline missing, metric definition unclear, threshold unknown | metrics.yaml, evaluation_report.md |
| Traceability Template | For connecting requirement, design, code, test, release, and evidence. | requirement ids missing, artifact link missing, test mapping absent | traceability_matrix.md, trace.json |

## E. Domain-Specific Enterprise Templates

| Template | Scenario | Key ambiguities | Main outputs |
|---|---|---|---|
| Procurement Approval Template | For internal purchase request and procurement approval systems. | approval threshold unknown, supplier scope unknown, budget rule missing | procurement_requirements.md, approval_rules.yaml |
| Expense Reimbursement Template | For employee expense claims, invoice review, finance approval, and payment tracking. | policy unknown, invoice validation unclear, payment integration unknown | expense_requirements.md, policy_rules.yaml |
| HR Onboarding Template | For onboarding employees across HR, IT, manager, equipment, account, and training tasks. | role package unknown, account list missing, equipment rule unknown | onboarding_workflow.md, raci.md |
| Contract Review Template | For legal/finance/business contract upload, review, versioning, approval, signature, and archive. | review sequence unknown, signature platform unclear, version policy missing | contract_flow.md, document_policy.md |
| CRM Workflow Template | For lead, customer, opportunity, follow-up, sales stage, and reporting workflows. | sales stage unknown, ownership rule missing, report metric unclear | crm_requirements.md, pipeline_model.md |
| Inventory Management Template | For stock, warehouse, receiving, issuing, alerts, counting, and supplier-linked inventory. | warehouse model unknown, movement types missing, threshold unclear | inventory_model.md, stock_flow.md |
| Ticket / Service Desk Template | For support requests, incident tickets, assignment, SLA, escalation, and resolution tracking. | priority model unknown, SLA missing, assignment rule unclear | ticket_workflow.md, sla_rules.yaml |
| Financial Reporting Template | For finance metrics, closing reports, approval, export, and audit evidence. | metric formula unknown, data source unclear, approval owner missing | financial_metric_catalog.md, validation_report.md |
| Internal Knowledge Base Template | For enterprise document repositories, search, ownership, review, permissions, and versioning. | taxonomy unknown, owner missing, permission unclear | kb_structure.md, content_policy.md |
| Compliance Evidence Template | For collecting, mapping, and maintaining evidence for audits and control frameworks. | control scope unknown, evidence format missing, owner unknown | control_matrix.md, evidence_log.md |
