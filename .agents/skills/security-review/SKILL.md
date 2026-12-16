---
name: Security Review
description: Review backend changes for security risks and unsafe handling
---

# Security Review

## Purpose

Identify security vulnerabilities introduced or exposed by backend changes.

## Procedure

1. Check authentication and authorization on every affected path.
2. Review input validation, injection risks and output encoding.
3. Check secrets handling and sensitive data exposure in logs/errors.
4. Review dependency and configuration changes for risk.
5. Record findings with severity and remediation expectations.

## Output

Security findings in the backend code review report.

## Quality Criteria

- Trust boundaries and authorization checks are verified.
- Sensitive data handling is reviewed.
- Security findings include concrete remediation guidance.
