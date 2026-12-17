export const learningTopics = [
  {
    id: "sql-injection",
    title: "SQL Injection",
    cwe: "CWE-89",
    definition: "SQL Injection happens when untrusted user input is concatenated directly into a database query string, allowing the input to alter SQL syntax and structure instead of acting purely as data.",
    where: "Login forms, search filters, product lookups, dynamic ORDER BY clauses, reporting queries, and administrative data tables.",
    example: "Unsafe: \"SELECT * FROM users WHERE name = '\" + name + \"'\"",
    impact: "Attackers can bypass authentication, extract confidential tables, modify or delete records, and in misconfigured databases execute administrative or OS-level commands.",
    principle: "Separate SQL structure from user values using PreparedStatement parameter binding (? placeholders) and strict allowlists for dynamic identifiers such as sort columns.",
    overview: "A SQL parser interprets query text before knowing where user input begins or ends. When Java strings are joined with '+', characters such as single quotes ('), SQL comments (--), or boolean keywords (OR, UNION) break out of the string literal and rewrite the database command itself.",
    attackScenario: "If the query is \"SELECT * FROM customers WHERE name = '\" + customer + \"'\" and an attacker supplies `' OR '1'='1`, the query turns into `WHERE name = '' OR '1'='1'`, which evaluates to true for every row and leaks the entire customers table.",
    vulnerableCode: `String sql = "SELECT id, email FROM users WHERE username = '" + username + "'";
Statement stmt = connection.createStatement();
ResultSet rs = stmt.executeQuery(sql);`,
    secureCode: `String sql = "SELECT id, email FROM users WHERE username = ?";
try (PreparedStatement ps = connection.prepareStatement(sql)) {
    ps.setString(1, username);
    try (ResultSet rs = ps.executeQuery()) {
        // Safely read matching user row
    }
}`,
    checklist: [
      "Always use PreparedStatement with ? placeholders for user-supplied values.",
      "Never concatenate user strings into SELECT, INSERT, UPDATE, or DELETE statements.",
      "For column names or sort directions (ORDER BY), map user input against a strict fixed allowlist."
    ]
  },
  {
    id: "nosql-injection",
    title: "NoSQL Injection",
    cwe: "CWE-943",
    definition: "NoSQL Injection occurs when untrusted input alters the structure, operators, or predicates of a document or key-value database query (such as MongoDB JSON queries).",
    where: "Document filters, JSON search endpoints, authentication lookups accepting JSON objects, and dynamic criteria builders.",
    example: "Unsafe: building a JSON/BSON query string like \"{ username: '\" + user + \"' }\"",
    impact: "Attackers inject query operators such as $ne, $gt, or $regex to bypass login checks, enumerate records, or extract sensitive fields without knowing valid credentials.",
    principle: "Use strongly typed query builder APIs (for example Filters.eq(\"username\", value)), enforce primitive string types on inputs, and reject query operator characters.",
    overview: "Even without SQL syntax, document databases interpret special operators inside JSON query documents. Interpolating raw input into query strings—or binding unvalidated JSON objects directly as filter criteria—lets an attacker turn an equality check into an arbitrary operator expression.",
    attackScenario: "If a lookup builds `{ username: '<input>' }` or accepts `{ \"$ne\": null }` as a query criterion, the database matches every document whose username is not null instead of matching one specific user.",
    vulnerableCode: `String query = "{ username: '" + userInput + "' }";
Document filter = Document.parse(query);
collection.find(filter);`,
    secureCode: `if (userInput == null || !userInput.matches("[A-Za-z0-9_]{3,30}")) {
    throw new IllegalArgumentException("Invalid username");
}
Bson filter = Filters.eq("username", userInput);
collection.find(filter);`,
    checklist: [
      "Construct queries using typed driver helpers such as Filters.eq instead of string concatenation.",
      "Reject unexpected objects, braces ({}), and operator prefixes ($) when only plain scalar strings are expected.",
      "Validate input format and length before querying."
    ]
  },
  {
    id: "command-injection",
    title: "Command Injection",
    cwe: "CWE-78",
    definition: "OS Command Injection happens when user input is passed into a system shell or command string, letting an attacker run arbitrary operating-system commands with the server's privileges.",
    where: "Report generators, file conversion wrappers, ping/network diagnostic utilities, archive scripts, and image processors.",
    example: "Unsafe: Runtime.getRuntime().exec(\"echo \" + reportName)",
    impact: "Complete compromise of the application host: attackers can read environment secrets, modify files, pivot across internal networks, or establish persistent backdoors.",
    principle: "Avoid invoking OS commands whenever a Java library exists; otherwise map user choices to a strict allowlist and pass fixed argument arrays to ProcessBuilder without a shell.",
    overview: "When input enters a shell interpreter (`sh -c` or `cmd /c`) or unsplit command strings, shell metacharacters (`;`, `&&`, `|`, backticks, `$()`) act as command separators. Attackers append second commands that run alongside the intended utility.",
    attackScenario: "Passing `daily; cat /etc/passwd` or `daily && whoami` causes the shell to execute the report command first and immediately run the attacker's injected OS command afterward.",
    vulnerableCode: `String cmd = "sh -c 'generate-report " + reportName + "'";
Runtime.getRuntime().exec(cmd);`,
    secureCode: `Map<String, String> approved = Map.of("daily", "daily-mode", "weekly", "weekly-mode");
String mode = approved.get(reportName);
if (mode == null) {
    throw new IllegalArgumentException("Unsupported report");
}
new ProcessBuilder("/usr/local/bin/report-tool", "--mode", mode).start();`,
    checklist: [
      "Prefer native Java APIs over external OS processes whenever possible.",
      "Never invoke sh -c or cmd /c with user-supplied text.",
      "Map user selections to hardcoded constants and pass each argument separately in ProcessBuilder."
    ]
  },
  {
    id: "ldap-injection",
    title: "LDAP Injection",
    cwe: "CWE-90",
    definition: "LDAP Injection occurs when untrusted input is concatenated into an LDAP directory search filter without escaping or safe parameter binding.",
    where: "Corporate SSO login screens, employee directory search boxes, group membership checks, and user profile lookups.",
    example: "Unsafe: \"(uid=\" + username + \")\"",
    impact: "Attackers can modify directory filter logic to bypass authentication, enumerate all organizational accounts, or read restricted directory attributes.",
    principle: "Escape LDAP filter metacharacters (*, (, ), \\, NUL) according to RFC 4515, or use directory APIs that bind filter parameters separately.",
    overview: "LDAP filters use parentheses `(...)`, boolean operators (`&`, `|`, `!`), and wildcards (`*`). Injecting these characters into a filter string alters the tree of conditions evaluated by the directory server.",
    attackScenario: "Sending `*)(uid=*` turns `(uid=<input>)` into `(uid=*)(uid=*)`, matching every user entry in the directory rather than failing safely on a nonexistent username.",
    vulnerableCode: `String filter = "(&(uid=" + username + ")(objectClass=person))";
NamingEnumeration<?> results = ctx.search("ou=users,dc=corp", filter, controls);`,
    secureCode: `String filter = "(&(uid={0})(objectClass=person))";
SearchControls controls = new SearchControls();
NamingEnumeration<?> results = ctx.search("ou=users,dc=corp", filter, new Object[] { username }, controls);`,
    checklist: [
      "Use parameterized LDAP search filters ({0} placeholders with Object[] arguments).",
      "Reject or RFC-4515-escape *, (, ), \\, and null bytes in filter inputs.",
      "Escape DN components separately when constructing distinguished names."
    ]
  },
  {
    id: "xpath-injection",
    title: "XPath Injection",
    cwe: "CWE-643",
    definition: "XPath Injection occurs when untrusted user input is joined directly into an XPath query used to search or extract nodes from an XML document.",
    where: "XML-backed configuration lookups, account stores, SOAP payload routing, and legacy document query services.",
    example: "Unsafe: \"/accounts/account[owner='\" + owner + \"']\"",
    impact: "Attackers can manipulate query predicates to bypass access checks and read unauthorized sections of the XML document.",
    principle: "Bind user values through an XPathVariableResolver with a compiled static XPath expression, or replace XPath queries with typed XML object/DOM lookups.",
    overview: "XPath predicates evaluate quotes, brackets, boolean `or`/`and`, and node axis selectors. Without variable binding, a single quote in user input closes the string literal and lets the attacker evaluate always-true expressions.",
    attackScenario: "Submitting `' or '1'='1` turns `/accounts/account[owner='...']` into a predicate that matches every account node in the XML tree.",
    vulnerableCode: `String expr = "/accounts/account[owner='" + owner + "']/secret/text()";
String secret = xpath.evaluate(expr, xmlDocument);`,
    secureCode: `xpath.setXPathVariableResolver(varName -> "owner".equals(varName.getLocalPart()) ? owner : null);
String secret = xpath.compile("/accounts/account[owner=$owner]/secret/text()")
    .evaluate(xmlDocument);`,
    checklist: [
      "Never concatenate user input into XPath expressions.",
      "Use static XPath expressions with an XPathVariableResolver ($var).",
      "Consider deserializing or indexing XML into typed Java collections for simple lookups."
    ]
  },
  {
    id: "xml-injection",
    title: "XML Injection",
    cwe: "CWE-91",
    definition: "XML Injection happens when untrusted input is inserted directly into an XML document or response as raw string markup instead of safely encoded text nodes.",
    where: "XML API responses, RSS/Atom feeds, SAML assertions, XML configuration writers, and invoice/document exports.",
    example: "Unsafe: \"<user>\" + name + \"</user>\"",
    impact: "Attackers inject closing tags and new XML elements or attributes to alter downstream business logic, forge roles/permissions, or corrupt structured feeds.",
    principle: "Build XML documents through DOM, StAX (XMLStreamWriter.writeCharacters), or JAXB APIs that automatically escape special markup characters.",
    overview: "In XML, characters such as `<`, `>`, `&`, `'`, and `\"` define tag boundaries and attributes. Writing raw strings with `+` allows user text containing `</name><role>ADMIN</role>` to add attacker-controlled elements into the XML structure.",
    attackScenario: "If `name` is `bob</name><role>admin</role><name>x`, string concatenation closes the `<name>` tag early and injects a spoofed `<role>admin</role>` element into the XML payload.",
    vulnerableCode: `String xml = "<profile><name>" + displayName + "</name></profile>";
responseWriter.write(xml);`,
    secureCode: `XMLStreamWriter writer = XMLOutputFactory.newInstance().createXMLStreamWriter(out);
writer.writeStartElement("profile");
writer.writeStartElement("name");
writer.writeCharacters(displayName); // Automatically encodes <, >, &, etc.
writer.writeEndElement();
writer.writeEndElement();`,
    checklist: [
      "Use XMLStreamWriter.writeCharacters or DOM createTextNode instead of string building.",
      "Verify tags, attribute names, and schema structure via an XSD when exporting XML.",
      "Escape &, <, >, \", and ' if plain text encoding is explicitly required."
    ]
  },
  {
    id: "crlf-injection",
    title: "CRLF Injection",
    cwe: "CWE-93",
    definition: "CRLF Injection occurs when unvalidated Carriage Return (\\r) and Line Feed (\\n) characters enter HTTP headers, logs, or line-based protocols, letting attackers inject extra headers or split responses.",
    where: "HTTP redirects (Location), custom tracking/correlation headers, cookies, and multi-line audit logs.",
    example: "Unsafe: response.setHeader(\"X-Trace\", userValue)",
    impact: "Attackers can forge Set-Cookie headers, split HTTP responses (HTTP Response Splitting), poison web caches, trigger XSS, or forge log entries.",
    principle: "Explicitly reject \\r and \\n (CR and LF) characters in any header or log field and rely on updated framework APIs that validate header values.",
    overview: "HTTP separates headers using CRLF (`\\r\\n`) and separates headers from the response body with a blank line (`\\r\\n\\r\\n`). Allowing these characters inside a single header value turns one header line into multiple attacker-controlled headers or response bodies.",
    attackScenario: "Passing `ok\\r\\nSet-Cookie: admin=true` into a tracking header injects a `Set-Cookie` header directly into the victim's HTTP response.",
    vulnerableCode: `// Old/raw socket or unchecked header builder
out.print("X-Tracking: " + trackingId + "\\r\\n");`,
    secureCode: `if (trackingId == null || trackingId.indexOf('\\r') >= 0 || trackingId.indexOf('\\n') >= 0) {
    throw new IllegalArgumentException("Invalid header value");
}
response.setHeader("X-Tracking", trackingId);`,
    checklist: [
      "Reject any header value containing '\\r' (0x0D) or '\\n' (0x0A).",
      "Allowlist allowed characters for cookies, redirects, and tracking tokens.",
      "Sanitize line breaks before writing user strings into application logs."
    ]
  },
  {
    id: "template-ssti-injection",
    title: "Template / SSTI Injection",
    cwe: "CWE-1336",
    definition: "Server-Side Template Injection (SSTI) happens when user input is concatenated into the template source itself before compilation, rather than passed safely as a template model variable.",
    where: "Dynamic email bodies, custom PDF/invoice generators, CMS greeting banners, and notification renderers.",
    example: "Unsafe: engine.render(\"Welcome \" + userInput)",
    impact: "Attackers supply expressions like ${7*7} or #{T(java.lang.Runtime).getRuntime().exec(...)} to read server secrets or achieve Remote Code Execution (RCE).",
    principle: "Keep template files and strings completely static, pass user values exclusively through the template data model, and enable context-appropriate output auto-escaping.",
    overview: "Template engines (Freemarker, Velocity, Thymeleaf, Pebble) evaluate expressions embedded in template syntax. When user input becomes part of the template source rather than a model parameter, the engine executes whatever expression the attacker writes.",
    attackScenario: "Passing `${''.getClass().forName('java.lang.Runtime')}` into a dynamically built greeting string executes Java reflection on the server when the template compiles.",
    vulnerableCode: `String templateSource = "<h1>Hello " + username + "</h1>";
return templateEngine.evaluateString(templateSource, Map.of());`,
    secureCode: `String fixedTemplate = "<h1>Hello {{username}}</h1>";
return templateEngine.renderFixed(fixedTemplate, Map.of("username", escapeHtml(username)));`,
    checklist: [
      "Never build template source strings from user input.",
      "Always pass user data via separate model/context maps.",
      "Enable HTML auto-escaping in the template engine for web/email output."
    ]
  },
  {
    id: "code-injection",
    title: "Code Injection",
    cwe: "CWE-94",
    definition: "Code Injection happens when user-controlled text is evaluated as executable source code, scripting expressions, or dynamic reflection lookups.",
    where: "Dynamic formula calculators, rules engines, user-defined filters, SpEL/ScriptEngine evaluators, and workflow conditions.",
    example: "Unsafe: scriptEngine.eval(userExpression)",
    impact: "Direct Remote Code Execution (RCE) inside the JVM, allowing attackers to read files, dump memory, steal database credentials, or take over the server.",
    principle: "Never pass untrusted input to eval(), ScriptEngine, or unrestricted expression parsers; parse plain data (numbers, enums, allowlisted rule names) using strict typed parsers.",
    overview: "Scripting engines and expression evaluators expose full Java classes (`ProcessBuilder`, `Files`, `System`). Even brief arithmetic wrappers around `eval()` give attackers complete access to the JVM.",
    attackScenario: "A rule field expecting `1` to `5` instead receives `java.lang.Runtime.getRuntime().exec(\"whoami\")`, which runs immediately during `eval()`.",
    vulnerableCode: `ScriptEngine engine = new ScriptEngineManager().getEngineByName("js");
Object result = engine.eval("var level = " + userLevel + "; level;");`,
    secureCode: `int level = Integer.parseInt(userLevel);
if (level < 1 || level > 5) {
    throw new IllegalArgumentException("Level must be between 1 and 5");
}`,
    checklist: [
      "Never call ScriptEngine.eval or unrestricted expression parsers on user input.",
      "Use Integer.parseInt, enums, or Map lookups for rules and options.",
      "If user math expressions are required, write a minimal sandboxed tokenizer allowing only numbers and + - * /."
    ]
  },
  {
    id: "email-header-injection",
    title: "Email Header Injection",
    cwe: "CWE-93",
    definition: "Email Header Injection happens when unvalidated input containing CR/LF line breaks enters email Subject, From, Reply-To, or To fields, allowing extra SMTP headers like Bcc to be appended.",
    where: "Contact forms, support ticket alerts, password reset emails, and automated order notifications.",
    example: "Unsafe: rawHeaders = \"Subject: \" + subject + \"\\r\\n\"",
    impact: "Attackers hijack your mail server to send phishing/spam campaigns to third-party recipients via injected Cc/Bcc headers or overwrite email bodies.",
    principle: "Reject \\r and \\n characters in all email header inputs and use a modern mail library API (such as Jakarta Mail's MimeMessage.setSubject) that rejects multi-line header injection.",
    overview: "SMTP messages consist of header lines separated by `\\r\\n`. If a contact form's Subject field accepts a newline, an attacker injects `Bcc: victim1@example.com, ...` and abuses your trusted domain reputation.",
    attackScenario: "Submitting `Ticket\\r\\nBcc: all@target.test` appends a hidden `Bcc` header to the outgoing notification email.",
    vulnerableCode: `String smtpHeaders = "To: support@app.local\\r\\nSubject: " + ticketTitle + "\\r\\n";
rawMailSender.send(smtpHeaders, body);`,
    secureCode: `if (ticketTitle == null || ticketTitle.indexOf('\\r') >= 0 || ticketTitle.indexOf('\\n') >= 0) {
    throw new IllegalArgumentException("Invalid subject line");
}
mimeMessage.setSubject(ticketTitle, StandardCharsets.UTF_8.name());`,
    checklist: [
      "Reject '\\r' and '\\n' before setting Subject, Reply-To, or recipient fields.",
      "Never construct raw SMTP header strings manually.",
      "Prefer high-level Mail APIs with explicit UTF-8 encoding and strict validation."
    ]
  },
  {
    id: "xxe-injection",
    title: "XXE Injection (XML External Entities)",
    cwe: "CWE-611",
    definition: "XML External Entity (XXE) Injection happens when an XML parser processes untrusted XML with DOCTYPE declarations and external entity resolution enabled.",
    where: "XML file uploads, SOAP web services, SVG processors, DOCX/XLSX importers, and SAML endpoints.",
    example: "Unsafe: DocumentBuilderFactory.newInstance() without disabling DTDs",
    impact: "Attackers read arbitrary local server files (/etc/passwd, .env, application.yml), trigger SSRF requests to cloud metadata endpoints, or launch Billion Laughs DoS attacks.",
    principle: "Disable DOCTYPE declarations completely (`disallow-doctype-decl`) along with external general/parameter entities on DocumentBuilderFactory, SAXParserFactory, and XMLInputFactory.",
    overview: "By default, older XML parsers support `<!DOCTYPE>` and `<!ENTITY foo SYSTEM \"file:///...\">`. When parsed, the parser fetches the referenced local file or internal URL and embeds its contents directly into the parsed XML text node.",
    attackScenario: "An uploaded XML document starts with `<!DOCTYPE data [ <!ENTITY secret SYSTEM \"file:///etc/hostname\"> ]><user>&secret;</user>`, causing the parser to disclose the host file.",
    vulnerableCode: `DocumentBuilderFactory dbf = DocumentBuilderFactory.newInstance();
Document doc = dbf.newDocumentBuilder().parse(untrustedStream);`,
    secureCode: `DocumentBuilderFactory dbf = DocumentBuilderFactory.newInstance();
dbf.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
dbf.setFeature("http://xml.org/sax/features/external-general-entities", false);
dbf.setFeature("http://xml.org/sax/features/external-parameter-entities", false);
dbf.setXIncludeAware(false);
dbf.setExpandEntityReferences(false);
Document doc = dbf.newDocumentBuilder().parse(untrustedStream);`,
    checklist: [
      "Set disallow-doctype-decl = true on every XML parser factory.",
      "Disable external general entities, external parameter entities, and XInclude.",
      "Prefer JSON over XML for new APIs whenever XML is not strictly required."
    ]
  },
  {
    id: "graphql-injection",
    title: "GraphQL Injection",
    cwe: "CWE-943",
    definition: "GraphQL Injection happens when untrusted user input is interpolated directly into a GraphQL query/mutation string instead of being passed via strongly typed GraphQL variables.",
    where: "GraphQL client gateways, search resolvers, customer lookup mutations, and BFF proxy endpoints.",
    example: "Unsafe: \"{ customer(id: \\\"\" + id + \"\\\") { name } }\"",
    impact: "Attackers break out of argument strings to add unauthorized fields, invoke extra queries/mutations in a single request, or dump sensitive schema objects.",
    principle: "Always send a fixed GraphQL operation document and pass all dynamic inputs inside the separate JSON `variables` map with strict schema types (ID!, Int!, etc.).",
    overview: "Building GraphQL query strings dynamically lets an attacker close a quoted string (`\"`) or parenthesis (`)`), inject extra selections like `secrets { apiKey }`, or append second mutations inside the same request body.",
    attackScenario: "Supplying `42\") { email role } adminUsers { passwordHash } x(id:\"` inside string interpolation injects arbitrary sibling queries into one GraphQL execution.",
    vulnerableCode: `String query = "{ customer(id: \\"" + customerId + "\\") { name } }";
graphQlClient.postJson(Map.of("query", query));`,
    secureCode: `if (!customerId.matches("[1-9][0-9]*")) {
    throw new IllegalArgumentException("Customer ID must be digits");
}
String fixedQuery = "query GetCustomer($id: ID!) { customer(id: $id) { name } }";
graphQlClient.postJson(Map.of("query", fixedQuery, "variables", Map.of("id", customerId)));`,
    checklist: [
      "Use fixed GraphQL query strings and send all inputs inside the separate variables object.",
      "Declare strict non-null scalar types ($id: ID!, Int!) in the query signature.",
      "Validate identifier format before calling the GraphQL layer and disable introspection in production."
    ]
  }
];
