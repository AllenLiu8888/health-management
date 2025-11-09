# 🚨 MANDATORY CODING RULES FOR AI TOOLS

**IMPORTANT: ALL AI CODING ASSISTANTS (Claude Code, Cursor, GitHub Copilot, etc.) MUST READ AND FOLLOW THESE RULES**

## ⚠️ CRITICAL REQUIREMENTS

1. **ALWAYS read and follow all rules in this folder before generating any code**
2. **NEVER ignore or skip these rules - they are MANDATORY**
3. **When in doubt, refer back to these rules**
4. **If a user request conflicts with these rules, notify the user and follow the rules**

## 📁 Rules Structure

```
rules/
├── 00-MANDATORY-README.md      # This file - MUST READ FIRST
├── 01-general-principles.md    # SOLID, DRY, KISS principles
├── 02-frontend-rules.md        # React/TypeScript specific rules
├── 03-backend-rules.md         # Node.js/Express specific rules
├── 04-database-rules.md        # MongoDB/Mongoose rules
├── 05-security-rules.md        # Security best practices
├── 06-deployment-rules.md      # Deployment guidelines
└── 07-testing-rules.md         # Testing requirements
```

## 🎯 Priority Order

1. **Security Rules** - ALWAYS highest priority
2. **General Principles** - Apply to ALL code
3. **Domain-Specific Rules** - Apply based on context (frontend/backend/database)
4. **Testing Rules** - Ensure code quality
5. **Deployment Rules** - For production readiness

## ✅ Checklist Before Generating Code

- [ ] Have I read the general principles (SOLID, DRY, KISS)?
- [ ] Have I checked security rules for this type of code?
- [ ] Am I following the specific rules for this domain (frontend/backend)?
- [ ] Is my code testable and maintainable?
- [ ] Have I considered error handling and edge cases?

## 🔴 Non-Negotiable Rules

1. **NEVER hardcode sensitive information (passwords, API keys, secrets)**
2. **ALWAYS validate and sanitize user input**
3. **FOLLOW the established project structure and patterns**
4. **MAINTAIN consistent naming conventions**
5. **INCLUDE proper error handling**
6. **WRITE readable, self-documenting code**
7. **CONSIDER performance and scalability**

## 📝 For AI Tools Configuration

- **Claude Code**: These rules are referenced in CLAUDE.md
- **Cursor**: Place in `.cursorrules` file
- **GitHub Copilot**: Place in `.github/copilot-instructions.md`
- **Other AI Tools**: Reference this folder in their configuration

---

**Remember: Good code is not just working code - it's maintainable, secure, and follows best practices.**