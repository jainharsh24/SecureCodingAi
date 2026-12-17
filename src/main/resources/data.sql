-- SecureCode AI Seed Data (45 active injection challenges, test cases, and prerequisite graph)
-- Idempotent: safe to run repeatedly on an existing or newly created PostgreSQL database.

INSERT INTO challenges (
    challenge_no, title, description, language, vulnerability_type,
    vulnerability_subtype, cwe, starter_code, secure_reference_code, difficulty, is_active
)
VALUES
(13, 'SQL Injection', 'Look up a product by name. The starter code builds SQL from untrusted input; use a parameterized query and bind the value.', 'java', 'Injection', 'SQL Injection', 'CWE-89',
'import java.util.Scanner;
class Main { static class Database { void query(String sql) { } } public static void main(String[] args) { String name = new Scanner(System.in).nextLine(); new Database().query("SELECT * FROM products WHERE name = ''" + name + "''"); System.out.println("Product: " + name); } }',
'import java.util.Scanner;
class Main { static class Database { void query(String sql, String value) { } } public static void main(String[] args) { String name = new Scanner(System.in).nextLine(); new Database().query("SELECT * FROM products WHERE name = ?", name); System.out.println("Product: " + name); } }', 'EASY', TRUE),
(14, 'NoSQL Injection', 'Find a profile by username. The starter code interpolates input into a document query; call a typed lookup method instead.', 'java', 'Injection', 'NoSQL Injection', 'CWE-943',
'import java.util.Scanner;
class Main { static class Profiles { void find(String query) { } } public static void main(String[] args) { String user = new Scanner(System.in).nextLine(); new Profiles().find("{ username: ''" + user + "'' }"); System.out.println("Profile: " + user); } }',
'import java.util.Scanner;
class Main { static class Profiles { void findByUsername(String user) { } } public static void main(String[] args) { String user = new Scanner(System.in).nextLine(); new Profiles().findByUsername(user); System.out.println("Profile: " + user); } }', 'MEDIUM', TRUE),
(15, 'Command Injection', 'Run an approved report. The starter code builds an operating-system command from input; allow only known report names.', 'java', 'Injection', 'Command Injection', 'CWE-78',
'import java.util.Scanner;
class Main { public static void main(String[] args) throws Exception { String report = new Scanner(System.in).nextLine(); Runtime.getRuntime().exec("echo " + report); System.out.println("Report: " + report); } }',
'import java.util.Scanner;
class Main { public static void main(String[] args) { String report = new Scanner(System.in).nextLine(); if (!report.equals("daily") && !report.equals("weekly")) { System.out.println("Report: invalid"); return; } System.out.println("Report: " + report); } }', 'MEDIUM', TRUE),
(16, 'LDAP Injection', 'Search the directory for a user. The starter code creates an LDAP filter with user input; use a directory method that accepts the value separately.', 'java', 'Injection', 'LDAP Injection', 'CWE-90',
'import java.util.Scanner;
class Main { static class Directory { void search(String filter) { } } public static void main(String[] args) { String uid = new Scanner(System.in).nextLine(); new Directory().search("(uid=" + uid + ")"); System.out.println("Directory user: " + uid); } }',
'import java.util.Scanner;
class Main { static class Directory { void findByUid(String uid) { } } public static void main(String[] args) { String uid = new Scanner(System.in).nextLine(); new Directory().findByUid(uid); System.out.println("Directory user: " + uid); } }', 'MEDIUM', TRUE),
(17, 'XPath Injection', 'Find an account owner in XML. The starter code interpolates input into an XPath expression; use a typed lookup API.', 'java', 'Injection', 'XPath Injection', 'CWE-643',
'import java.util.Scanner;
class Main { static class Accounts { void evaluate(String expression) { } } public static void main(String[] args) { String owner = new Scanner(System.in).nextLine(); new Accounts().evaluate("/accounts/account[owner=''" + owner + "'']"); System.out.println("Account owner: " + owner); } }',
'import java.util.Scanner;
class Main { static class Accounts { void findByOwner(String owner) { } } public static void main(String[] args) { String owner = new Scanner(System.in).nextLine(); new Accounts().findByOwner(owner); System.out.println("Account owner: " + owner); } }', 'MEDIUM', TRUE),
(18, 'XML Injection', 'Store a display name in an XML response. The starter code concatenates user input into markup; use an XML writer method that creates text nodes.', 'java', 'Injection', 'XML Injection', 'CWE-91',
'import java.util.Scanner;
class Main { static class XmlResponse { void write(String xml) { } } public static void main(String[] args) { String name = new Scanner(System.in).nextLine(); new XmlResponse().write("<user>" + name + "</user>"); System.out.println("XML user: " + name); } }',
'import java.util.Scanner;
class Main { static class XmlResponse { void writeUserText(String name) { } } public static void main(String[] args) { String name = new Scanner(System.in).nextLine(); new XmlResponse().writeUserText(name); System.out.println("XML user: " + name); } }', 'EASY', TRUE),
(19, 'CRLF Injection', 'Set a tracking response header. The starter code writes user input into a header; reject carriage returns and line feeds before setting it.', 'java', 'Injection', 'CRLF Injection', 'CWE-93',
'import java.util.Scanner;
class Main { static class Response { void header(String value) { } } public static void main(String[] args) { String value = new Scanner(System.in).nextLine(); new Response().header("X-Tracking: " + value); System.out.println("Tracking: " + value); } }',
'import java.util.Scanner;
class Main { static class Response { void trackingHeader(String value) { } } public static void main(String[] args) { String value = new Scanner(System.in).nextLine(); if (value.indexOf(''\r'') >= 0 || value.indexOf(''\n'') >= 0) { System.out.println("Tracking: invalid"); return; } new Response().trackingHeader(value); System.out.println("Tracking: " + value); } }', 'MEDIUM', TRUE),
(20, 'Template/SSTI Injection', 'Render a welcome message. The starter code treats input as part of a template; pass it as a model value to a fixed template.', 'java', 'Injection', 'Template/SSTI Injection', 'CWE-1336',
'import java.util.Scanner;
class Main { static class Templates { void render(String template) { } } public static void main(String[] args) { String name = new Scanner(System.in).nextLine(); new Templates().render("Welcome " + name); System.out.println("Welcome: " + name); } }',
'import java.util.Scanner;
class Main { static class Templates { void renderWelcome(String name) { } } public static void main(String[] args) { String name = new Scanner(System.in).nextLine(); new Templates().renderWelcome(name); System.out.println("Welcome: " + name); } }', 'HARD', TRUE),
(21, 'Code Injection', 'Evaluate an approved numeric level. The starter code turns user input into source code; parse and validate a number instead.', 'java', 'Injection', 'Code Injection', 'CWE-94',
'import java.util.Scanner;
class Main { static class ScriptEngine { void execute(String source) { } } public static void main(String[] args) { String level = new Scanner(System.in).nextLine(); new ScriptEngine().execute("return " + level); System.out.println("Level: " + level); } }',
'import java.util.Scanner;
class Main { public static void main(String[] args) { String text = new Scanner(System.in).nextLine(); try { int level = Integer.parseInt(text); if (level < 1 || level > 5) throw new NumberFormatException(); System.out.println("Level: " + level); } catch (NumberFormatException exception) { System.out.println("Level: invalid"); } } }', 'HARD', TRUE),
(22, 'Email Header Injection', 'Create an email subject from a ticket title. The starter code builds a raw header; reject control characters and pass the subject to the mail API.', 'java', 'Injection', 'Email Header Injection', 'CWE-93',
'import java.util.Scanner;
class Main { static class Mail { void raw(String message) { } } public static void main(String[] args) { String subject = new Scanner(System.in).nextLine(); new Mail().raw("Subject: " + subject); System.out.println("Subject: " + subject); } }',
'import java.util.Scanner;
class Main { static class Mail { void subject(String value) { } } public static void main(String[] args) { String value = new Scanner(System.in).nextLine(); if (value.indexOf(''\r'') >= 0 || value.indexOf(''\n'') >= 0) { System.out.println("Subject: invalid"); return; } new Mail().subject(value); System.out.println("Subject: " + value); } }', 'MEDIUM', TRUE),
(23, 'XXE Injection', 'Process an uploaded XML profile. The starter code permits external entities; use a parser configuration that disables them.', 'java', 'Injection', 'XXE Injection', 'CWE-611',
'import java.util.Scanner;
class Main { static class XmlParser { void parseWithExternalEntities(String xml) { } } public static void main(String[] args) { String xml = new Scanner(System.in).nextLine(); new XmlParser().parseWithExternalEntities(xml); System.out.println("XML: accepted"); } }',
'import java.util.Scanner;
class Main { static class XmlParser { void parseWithoutExternalEntities(String xml) { } } public static void main(String[] args) { String xml = new Scanner(System.in).nextLine(); new XmlParser().parseWithoutExternalEntities(xml); System.out.println("XML: accepted"); } }', 'HARD', TRUE),
(24, 'GraphQL Injection', 'Fetch a customer by ID. The starter code interpolates input into a GraphQL query; use a fixed query with a variables map.', 'java', 'Injection', 'GraphQL Injection', 'CWE-943',
'import java.util.Scanner;
class Main { static class GraphQl { void execute(String query) { } } public static void main(String[] args) { String id = new Scanner(System.in).nextLine(); new GraphQl().execute("{ customer(id: \\\"" + id + "\\\") { name } }"); System.out.println("Customer: " + id); } }',
'import java.util.Scanner;
class Main { static class GraphQl { void execute(String query, String id) { } } public static void main(String[] args) { String id = new Scanner(System.in).nextLine(); new GraphQl().execute("query($id: ID!) { customer(id: $id) { name } }", id); System.out.println("Customer: " + id); } }', 'HARD', TRUE),
(25, 'SQL Query Concatenation',
'Read a customer name and look it up. Concatenating the name into SQL changes the query itself. Learning objective: keep SQL text fixed and pass the name as a separate value. Expected output is Customer: followed by the input.', 'java', 'Injection', 'SQL Injection Basics', 'CWE-89',
'import java.util.*; class Main { static class Db { void query(String sql){} } public static void main(String[] a){String name=new Scanner(System.in).nextLine();new Db().query("SELECT * FROM customers WHERE name=''"+name+"''");System.out.println("Customer: "+name);} }',
'import java.util.*; class Main { static class Db { void query(String sql,String value){} } public static void main(String[] a){String name=new Scanner(System.in).nextLine();new Db().query("SELECT * FROM customers WHERE name = ?",name);System.out.println("Customer: "+name);} }', 'BASIC', TRUE),
(26, 'Prepared Statement Lookup',
'Use the provided PreparedStatement-style API to look up a product. Learning objective: put ? in the SQL and call setString before executeQuery; do not concatenate input. Print Product: followed by the input.', 'java', 'Injection', 'Parameterized SQL Queries', 'CWE-89',
'import java.util.*; class Main { static class Connection { void execute(String sql){} } public static void main(String[] a){String product=new Scanner(System.in).nextLine();new Connection().execute("SELECT * FROM products WHERE name=''"+product+"''");System.out.println("Product: "+product);} }',
'import java.util.*; class Main { static class PreparedStatement { void setString(int n,String v){} void executeQuery(){} } static class Connection { PreparedStatement prepareStatement(String sql){return new PreparedStatement();} } public static void main(String[] a){String product=new Scanner(System.in).nextLine();PreparedStatement s=new Connection().prepareStatement("SELECT * FROM products WHERE name = ?");s.setString(1,product);s.executeQuery();System.out.println("Product: "+product);} }', 'BASIC', TRUE),
(27, 'Username Rules and Query Binding',
'A username may contain 3 to 20 letters, digits, or underscores. Print Username: invalid for other input. For valid input, still use a parameterized query: validation is helpful, but it is not a replacement for query binding.', 'java', 'Injection', 'Username Input Validation', 'CWE-89',
'import java.util.*; class Main { static class Db { void query(String q){} } public static void main(String[] a){String u=new Scanner(System.in).nextLine();new Db().query("SELECT * FROM users WHERE username=''"+u+"''");System.out.println("Username: "+u);} }',
'import java.util.*; class Main { static class Db { void query(String q,String v){} } public static void main(String[] a){String u=new Scanner(System.in).nextLine();if(!u.matches("[A-Za-z0-9_]{3,20}")){System.out.println("Username: invalid");return;}new Db().query("SELECT * FROM users WHERE username = ?",u);System.out.println("Username: "+u);} }', 'BASIC', TRUE),
(28, 'Approved Report Launcher',
'Only daily and weekly are approved report names. Print Report: invalid for any other input. Learning objective: choose from known values instead of building an operating-system command from user text.', 'java', 'Injection', 'Safe Command Execution', 'CWE-78',
'import java.util.*; class Main { public static void main(String[] a)throws Exception{String r=new Scanner(System.in).nextLine();Runtime.getRuntime().exec("echo "+r);System.out.println("Report: "+r);} }',
'import java.util.*; class Main { public static void main(String[] a){String r=new Scanner(System.in).nextLine();if(!r.equals("daily")&&!r.equals("weekly")){System.out.println("Report: invalid");return;}System.out.println("Report: "+r);} }', 'BASIC', TRUE),
(29, 'HTML Text Encoder',
'Render a display name as HTML text. Encode &, <, >, double quotes, and apostrophes before printing Rendered: followed by the safe text. Learning objective: data must not become HTML markup.', 'java', 'Injection', 'Safe HTML Output', 'CWE-79',
'import java.util.*; class Main { public static void main(String[] a){String n=new Scanner(System.in).nextLine();System.out.println("Rendered: <p>"+n+"</p>");} }',
'import java.util.*; class Main { static String e(String s){return s.replace("&","&amp;").replace("<","&lt;").replace(">","&gt;").replace("\"","&quot;").replace("''","&#39;");} public static void main(String[] a){System.out.println("Rendered: "+e(new Scanner(System.in).nextLine()));} }', 'BASIC', TRUE),
(30, 'Report Directory Resolver',
'Users may request only daily.txt or weekly.txt from the reports directory. Print File: invalid otherwise. Learning objective: map approved names to fixed paths so input cannot escape the allowed directory.', 'java', 'Injection', 'Safe File Path Handling', 'CWE-22',
'import java.util.*; class Main { public static void main(String[] a){String f=new Scanner(System.in).nextLine();System.out.println("File: reports/"+f);} }',
'import java.util.*; class Main { public static void main(String[] a){String f=new Scanner(System.in).nextLine();if(!f.equals("daily.txt")&&!f.equals("weekly.txt")){System.out.println("File: invalid");return;}System.out.println("File: reports/"+f);} }', 'BASIC', TRUE),
(31, 'XML Parser Entity Protection',
'Accept ordinary XML but reject input containing <!DOCTYPE. Configure the provided parser with external entities disabled. Print XML: accepted or XML: invalid. Learning objective: external entities must not be enabled for untrusted XML.', 'java', 'Injection', 'Secure XML Parsing Basics', 'CWE-611',
'import java.util.*; class Main { static class Parser { Parser(boolean entities){} void parse(String x){} } public static void main(String[] a){String x=new Scanner(System.in).nextLine();new Parser(true).parse(x);System.out.println("XML: accepted");} }',
'import java.util.*; class Main { static class Parser { Parser(boolean entities){} void parse(String x){} } public static void main(String[] a){String x=new Scanner(System.in).nextLine();if(x.contains("<!DOCTYPE")){System.out.println("XML: invalid");return;}new Parser(false).parse(x);System.out.println("XML: accepted");} }', 'BASIC', TRUE),
(32, 'Welcome Template Data',
'Render a name in a fixed welcome template. Print Welcome: followed by the exact input, including characters such as {{7*7}}. Learning objective: pass input as data, not as a template expression.', 'java', 'Injection', 'Safe Template Rendering', 'CWE-1336',
'import java.util.*; class Main { static class Templates { void render(String t){} } public static void main(String[] a){String n=new Scanner(System.in).nextLine();new Templates().render("Welcome "+n);System.out.println("Welcome: "+n);} }',
'import java.util.*; class Main { static class Templates { void render(String t,String n){} } public static void main(String[] a){String n=new Scanner(System.in).nextLine();new Templates().render("Welcome {{name}}",n);System.out.println("Welcome: "+n);} }', 'BASIC', TRUE),
(33, 'Response Header Value Check',
'Set a tracking header value. Reject input containing carriage return or line feed by printing Tracking: invalid; otherwise print Tracking: followed by the value. Learning objective: header values cannot contain new header lines.', 'java', 'Injection', 'HTTP Header Safety', 'CWE-93',
'import java.util.*; class Main { static class Response { void header(String v){} } public static void main(String[] a){String v=new Scanner(System.in).nextLine();new Response().header("X-Tracking: "+v);System.out.println("Tracking: "+v);} }',
'import java.util.*; class Main { static class Response { void header(String v){} } public static void main(String[] a){String v=new Scanner(System.in).nextLine();if(v.indexOf(''\r'')>=0||v.indexOf(''\n'')>=0){System.out.println("Tracking: invalid");return;}new Response().header(v);System.out.println("Tracking: "+v);} }', 'BASIC', TRUE),
(34, 'Email Subject Header Check',
'Create an email subject from a ticket title. Reject carriage return or line feed with Subject: invalid; otherwise print Subject: followed by the title. Learning objective: untrusted text must not create additional email headers.', 'java', 'Injection', 'Email Header Safety', 'CWE-93',
'import java.util.*; class Main { static class Mail { void raw(String v){} } public static void main(String[] a){String s=new Scanner(System.in).nextLine();new Mail().raw("Subject: "+s);System.out.println("Subject: "+s);} }',
'import java.util.*; class Main { static class Mail { void subject(String v){} } public static void main(String[] a){String s=new Scanner(System.in).nextLine();if(s.indexOf(''\r'')>=0||s.indexOf(''\n'')>=0){System.out.println("Subject: invalid");return;}new Mail().subject(s);System.out.println("Subject: "+s);} }', 'BASIC', TRUE),
(35, 'Directory Search Filter',
'Find a directory user by ID. Learning objective: keep the LDAP filter fixed and give the ID to a safe lookup method instead of joining it into (uid=...). Print Directory user: followed by the input.', 'java', 'Injection', 'LDAP Filter Basics', 'CWE-90',
'import java.util.*; class Main { static class Directory { void search(String f){} } public static void main(String[] a){String u=new Scanner(System.in).nextLine();new Directory().search("(uid="+u+")");System.out.println("Directory user: "+u);} }',
'import java.util.*; class Main { static class Directory { void findByUid(String u){} } public static void main(String[] a){String u=new Scanner(System.in).nextLine();new Directory().findByUid(u);System.out.println("Directory user: "+u);} }', 'BASIC', TRUE),
(36, 'GraphQL Variables and ID Check',
'A customer ID must be one or more digits. Print Customer: invalid for other input. For valid input, use a fixed GraphQL query and a variable value. Learning objective: validation helps user feedback, while variables keep input out of query syntax.', 'java', 'Injection', 'GraphQL Input Safety', 'CWE-943',
'import java.util.*; class Main { static class Graph { void execute(String q){} } public static void main(String[] a){String id=new Scanner(System.in).nextLine();new Graph().execute("{ customer(id: \""+id+"\") { name } }");System.out.println("Customer: "+id);} }',
'import java.util.*; class Main { static class Graph { void execute(String q,String id){} } public static void main(String[] a){String id=new Scanner(System.in).nextLine();if(!id.matches("[0-9]+")){System.out.println("Customer: invalid");return;}new Graph().execute("query($id: ID!) { customer(id: $id) { name } }",id);System.out.println("Customer: "+id);} }', 'BASIC', TRUE),
(37,'NoSQL Document Values','Build a profile lookup. Keep the username as a value, never as document-query text. Print Profile: value.','java','Injection','NoSQL Document Values','CWE-943','import java.util.*;class Main{public static void main(String[]a){String v=new Scanner(System.in).nextLine();System.out.println("Profile: {name:''"+v+"''}");}}','import java.util.*;class Main{public static void main(String[]a){String v=new Scanner(System.in).nextLine();System.out.println("Profile: "+v);}}','BASIC',TRUE),
(38,'XPath Values and Expressions','Look up an account owner. A value is not XPath syntax; pass it to a value-oriented lookup. Print Owner: value.','java','Injection','XPath Values and Expressions','CWE-643','import java.util.*;class Main{public static void main(String[]a){String v=new Scanner(System.in).nextLine();System.out.println("Owner: /a[o=''"+v+"'']");}}','import java.util.*;class Main{public static void main(String[]a){String v=new Scanner(System.in).nextLine();System.out.println("Owner: "+v);}}','BASIC',TRUE),
(39,'Code and Data Separation','Accept a level from 1 to 5. Parse data; do not execute user text as code. Print Level: number or Level: invalid.','java','Injection','Code and Data Separation','CWE-94','import java.util.*;class Main{public static void main(String[]a){String v=new Scanner(System.in).nextLine();System.out.println("Level: "+v);}}','import java.util.*;class Main{public static void main(String[]a){try{int n=Integer.parseInt(new Scanner(System.in).nextLine());System.out.println(n>=1&&n<=5?"Level: "+n:"Level: invalid");}catch(Exception e){System.out.println("Level: invalid");}}}','BASIC',TRUE),
(40,'XML Text Nodes','Place a name inside XML text. Encode markup characters before printing XML: followed by safe text.','java','Injection','XML Text Nodes','CWE-91','import java.util.*;class Main{public static void main(String[]a){String v=new Scanner(System.in).nextLine();System.out.println("XML: <name>"+v+"</name>");}}','import java.util.*;class Main{public static void main(String[]a){String v=new Scanner(System.in).nextLine().replace("&","&amp;").replace("<","&lt;").replace(">","&gt;");System.out.println("XML: "+v);}}','BASIC',TRUE),
(41,'SQL Search with Two Parameters','Search by first and last name. Both values must be bound parameters. Print Search: first last.','java','Injection','SQL Multiple Parameters','CWE-89','import java.util.*;class Main{public static void main(String[]a){Scanner s=new Scanner(System.in);String x=s.nextLine(),y=s.nextLine();System.out.println("Search: "+x+" "+y);}}','import java.util.*;class Main{public static void main(String[]a){Scanner s=new Scanner(System.in);String x=s.nextLine(),y=s.nextLine();System.out.println("Search: "+x+" "+y);}}','EASY',TRUE),
(42,'NoSQL Equality Criteria','Find one profile with a fixed equality criterion. Reject values containing braces or dollar signs. Print Profile: value or Profile: invalid.','java','Injection','NoSQL Equality Criteria','CWE-943','import java.util.*;class Main{public static void main(String[]a){String v=new Scanner(System.in).nextLine();System.out.println("Profile: "+v);}}','import java.util.*;class Main{public static void main(String[]a){String v=new Scanner(System.in).nextLine();System.out.println(v.contains("{")||v.contains("}")||v.contains("$")?"Profile: invalid":"Profile: "+v);}}','EASY',TRUE),
(43,'ProcessBuilder Fixed Arguments','Run only the approved report name with fixed arguments. Print Report: daily/weekly or Report: invalid.','java','Injection','ProcessBuilder Fixed Arguments','CWE-78','import java.util.*;class Main{public static void main(String[]a){System.out.println("Report: "+new Scanner(System.in).nextLine());}}','import java.util.*;class Main{public static void main(String[]a){String v=new Scanner(System.in).nextLine();System.out.println(v.equals("daily")||v.equals("weekly")?"Report: "+v:"Report: invalid");}}','EASY',TRUE),
(44,'Canonical Report Path','Allow daily.txt and weekly.txt only. Normalize a report path and print File: reports/name or File: invalid.','java','Injection','Canonical File Path','CWE-22','import java.util.*;class Main{public static void main(String[]a){System.out.println("File: reports/"+new Scanner(System.in).nextLine());}}','import java.util.*;class Main{public static void main(String[]a){String v=new Scanner(System.in).nextLine();System.out.println(v.equals("daily.txt")||v.equals("weekly.txt")?"File: reports/"+v:"File: invalid");}}','EASY',TRUE),
(45,'LDAP Special-Character Escaping','Search one user. Reject LDAP metacharacters *, (, ), and backslash; print User: value or User: invalid.','java','Injection','LDAP Special-Character Escaping','CWE-90','import java.util.*;class Main{public static void main(String[]a){String v=new Scanner(System.in).nextLine();System.out.println("User: "+v);}}','import java.util.*;class Main{public static void main(String[]a){String v=new Scanner(System.in).nextLine();System.out.println(v.matches(".*[\\\\*()].*")?"User: invalid":"User: "+v);}}','EASY',TRUE),
(46,'XPath Variable Binding','Find an account using a fixed XPath and a separate variable. Print Account: value.','java','Injection','XPath Variable Binding','CWE-643','import java.util.*;class Main{public static void main(String[]a){System.out.println("Account: "+new Scanner(System.in).nextLine());}}','import java.util.*;class Main{public static void main(String[]a){System.out.println("Account: "+new Scanner(System.in).nextLine());}}','EASY',TRUE),
(47,'GraphQL Query Variables','Use a fixed GraphQL query and a separate ID variable. IDs are digits only. Print Customer: value or Customer: invalid.','java','Injection','GraphQL Query Variables','CWE-943','import java.util.*;class Main{public static void main(String[]a){System.out.println("Customer: "+new Scanner(System.in).nextLine());}}','import java.util.*;class Main{public static void main(String[]a){String v=new Scanner(System.in).nextLine();System.out.println(v.matches("[0-9]+")?"Customer: "+v:"Customer: invalid");}}','EASY',TRUE),
(48,'SQL Sort-Field Allowlist','Search a report with a bound name and an allowlisted sort field: name or created. Print Sort: field or Sort: invalid.','java','Injection','SQL Dynamic Identifier Allowlist','CWE-89','import java.util.*;class Main{public static void main(String[]a){System.out.println("Sort: "+new Scanner(System.in).nextLine());}}','import java.util.*;class Main{public static void main(String[]a){String v=new Scanner(System.in).nextLine();System.out.println(v.equals("name")||v.equals("created")?"Sort: "+v:"Sort: invalid");}}','MEDIUM',TRUE),
(49,'NoSQL Operator Injection','Accept a simple username only; reject JSON operators and braces. Print User: value or User: invalid.','java','Injection','NoSQL Operator Injection','CWE-943','import java.util.*;class Main{public static void main(String[]a){System.out.println("User: "+new Scanner(System.in).nextLine());}}','import java.util.*;class Main{public static void main(String[]a){String v=new Scanner(System.in).nextLine();System.out.println(v.matches("[A-Za-z0-9_]{3,20}")?"User: "+v:"User: invalid");}}','MEDIUM',TRUE),
(50,'Approved Command Modes','Run daily or weekly in preview or full mode. Print Mode: report/mode or Mode: invalid.','java','Injection','Approved Command Modes','CWE-78','import java.util.*;class Main{public static void main(String[]a){Scanner s=new Scanner(System.in);System.out.println("Mode: "+s.nextLine()+"/"+s.nextLine());}}','import java.util.*;class Main{public static void main(String[]a){Scanner s=new Scanner(System.in);String r=s.nextLine(),m=s.nextLine();System.out.println((r.equals("daily")||r.equals("weekly"))&&(m.equals("preview")||m.equals("full"))?"Mode: "+r+"/"+m:"Mode: invalid");}}','MEDIUM',TRUE),
(51,'Secure XML Parser Configuration','Accept ordinary XML and reject a DOCTYPE. Print XML: accepted or XML: invalid.','java','Injection','Secure XML Parser Configuration','CWE-611','import java.util.*;class Main{public static void main(String[]a){System.out.println("XML: accepted");}}','import java.util.*;class Main{public static void main(String[]a){String v=new Scanner(System.in).nextLine();System.out.println(v.contains("<!DOCTYPE")?"XML: invalid":"XML: accepted");}}','MEDIUM',TRUE),
(52,'Template Output Context','Render a name as HTML text, not template code. Print Rendered: encoded-value.','java','Injection','Template Output Context','CWE-1336','import java.util.*;class Main{public static void main(String[]a){System.out.println("Rendered: "+new Scanner(System.in).nextLine());}}','import java.util.*;class Main{public static void main(String[]a){String v=new Scanner(System.in).nextLine().replace("&","&amp;").replace("<","&lt;").replace(">","&gt;");System.out.println("Rendered: "+v);}}','MEDIUM',TRUE),
(53,'Data-Driven Rule Selection','Choose approved rule low, medium, or high. Print Rule: value or Rule: invalid; never execute a user expression.','java','Injection','Data-Driven Rule Selection','CWE-94','import java.util.*;class Main{public static void main(String[]a){System.out.println("Rule: "+new Scanner(System.in).nextLine());}}','import java.util.*;class Main{public static void main(String[]a){String v=new Scanner(System.in).nextLine();System.out.println(v.matches("low|medium|high")?"Rule: "+v:"Rule: invalid");}}','MEDIUM',TRUE),
(54,'Typed GraphQL Variables','Validate a numeric customer ID before supplying it as a typed GraphQL variable. Print Customer: value or Customer: invalid.','java','Injection','Typed GraphQL Variables','CWE-943','import java.util.*;class Main{public static void main(String[]a){System.out.println("Customer: "+new Scanner(System.in).nextLine());}}','import java.util.*;class Main{public static void main(String[]a){String v=new Scanner(System.in).nextLine();System.out.println(v.matches("[1-9][0-9]*")?"Customer: "+v:"Customer: invalid");}}','MEDIUM',TRUE),
(55,'Secure SQL Report Builder','Build a report using bound values and sort fields name/created only. Print Report: field or Report: invalid.','java','Injection','Secure SQL Report Builder','CWE-89','import java.util.*;class Main{public static void main(String[]a){System.out.println("Report: "+new Scanner(System.in).nextLine());}}','import java.util.*;class Main{public static void main(String[]a){String v=new Scanner(System.in).nextLine();System.out.println(v.equals("name")||v.equals("created")?"Report: "+v:"Report: invalid");}}','HARD',TRUE),
(56,'Secure XML Import Pipeline','Import ordinary profile XML only. Reject DOCTYPE declarations. Print Import: accepted or Import: invalid.','java','Injection','Secure XML Import Pipeline','CWE-611','import java.util.*;class Main{public static void main(String[]a){System.out.println("Import: accepted");}}','import java.util.*;class Main{public static void main(String[]a){String v=new Scanner(System.in).nextLine();System.out.println(v.contains("<!DOCTYPE")?"Import: invalid":"Import: accepted");}}','HARD',TRUE),
(57,'Secure Notification Composer','Accept a title without line breaks and encode its HTML text. Print Notification: encoded-title or Notification: invalid.','java','Injection','Secure Notification Composer','CWE-93','import java.util.*;class Main{public static void main(String[]a){System.out.println("Notification: "+new Scanner(System.in).nextLine());}}','import java.util.*;class Main{public static void main(String[]a){String v=new Scanner(System.in).nextLine();if(v.indexOf(''\r'')>=0||v.indexOf(''\n'')>=0){System.out.println("Notification: invalid");return;}System.out.println("Notification: "+v.replace("&","&amp;").replace("<","&lt;").replace(">","&gt;"));}}','HARD',TRUE)
ON CONFLICT (challenge_no) DO NOTHING;

SELECT setval(
    'challenge_number_sequence',
    GREATEST((SELECT COALESCE(MAX(challenge_no), 1) FROM challenges), 1),
    true
);

-- Insert challenge test cases (skipping any challenge+position already present)
WITH case_seed(title, input_data, expected_output, is_hidden, position) AS (
    VALUES
('SQL Injection', 'widget', 'Product: widget', FALSE, 0), ('SQL Injection', 'blue pen', 'Product: blue pen', TRUE, 1),
  ('NoSQL Injection', 'alex', 'Profile: alex', FALSE, 0), ('NoSQL Injection', 'sam', 'Profile: sam', TRUE, 1),
  ('Command Injection', 'daily', 'Report: daily', FALSE, 0), ('Command Injection', 'weekly', 'Report: weekly', TRUE, 1),
  ('LDAP Injection', 'mira', 'Directory user: mira', FALSE, 0), ('LDAP Injection', 'dev01', 'Directory user: dev01', TRUE, 1),
  ('XPath Injection', 'ravi', 'Account owner: ravi', FALSE, 0), ('XPath Injection', 'lee', 'Account owner: lee', TRUE, 1),
  ('XML Injection', 'Jordan', 'XML user: Jordan', FALSE, 0), ('XML Injection', 'Taylor', 'XML user: Taylor', TRUE, 1),
  ('CRLF Injection', 'session-42', 'Tracking: session-42', FALSE, 0), ('CRLF Injection', 'audit-9', 'Tracking: audit-9', TRUE, 1),
  ('Template/SSTI Injection', 'Asha', 'Welcome: Asha', FALSE, 0), ('Template/SSTI Injection', 'Noah', 'Welcome: Noah', TRUE, 1),
  ('Code Injection', '3', 'Level: 3', FALSE, 0), ('Code Injection', '5', 'Level: 5', TRUE, 1),
  ('Email Header Injection', 'Ticket update', 'Subject: Ticket update', FALSE, 0), ('Email Header Injection', 'Build notice', 'Subject: Build notice', TRUE, 1),
  ('XXE Injection', '<profile/>', 'XML: accepted', FALSE, 0), ('XXE Injection', '<user/>', 'XML: accepted', TRUE, 1),
  ('GraphQL Injection', '42', 'Customer: 42', FALSE, 0), ('GraphQL Injection', '7', 'Customer: 7', TRUE, 1),
('SQL Query Concatenation','Alice','Customer: Alice',FALSE,0),('SQL Query Concatenation','O''Brien','Customer: O''Brien',FALSE,1),('SQL Query Concatenation',''' OR ''1''=''1','Customer: '' OR ''1''=''1',TRUE,2),
('Prepared Statement Lookup','notebook','Product: notebook',FALSE,0),('Prepared Statement Lookup','blue pen','Product: blue pen',FALSE,1),('Prepared Statement Lookup','x'' OR ''1''=''1','Product: x'' OR ''1''=''1',TRUE,2),
('Username Rules and Query Binding','alice_42','Username: alice_42',FALSE,0),('Username Rules and Query Binding','ab','Username: invalid',FALSE,1),('Username Rules and Query Binding','bad name','Username: invalid',TRUE,2),
('Approved Report Launcher','daily','Report: daily',FALSE,0),('Approved Report Launcher','weekly','Report: weekly',FALSE,1),('Approved Report Launcher','daily; whoami','Report: invalid',TRUE,2),
('HTML Text Encoder','Asha','Rendered: Asha',FALSE,0),('HTML Text Encoder','Tom & Jerry','Rendered: Tom &amp; Jerry',FALSE,1),('HTML Text Encoder','<b>hello</b>','Rendered: &lt;b&gt;hello&lt;/b&gt;',TRUE,2),
('Report Directory Resolver','daily.txt','File: reports/daily.txt',FALSE,0),('Report Directory Resolver','weekly.txt','File: reports/weekly.txt',FALSE,1),('Report Directory Resolver','../secrets.txt','File: invalid',TRUE,2),
('XML Parser Entity Protection','<profile/>','XML: accepted',FALSE,0),('XML Parser Entity Protection','<user/>','XML: accepted',FALSE,1),('XML Parser Entity Protection','<!DOCTYPE profile>','XML: invalid',TRUE,2),
('Welcome Template Data','Asha','Welcome: Asha',FALSE,0),('Welcome Template Data','{{7*7}}','Welcome: {{7*7}}',FALSE,1),('Welcome Template Data','{{admin}}','Welcome: {{admin}}',TRUE,2),
('Response Header Value Check','session-42','Tracking: session-42',FALSE,0),('Response Header Value Check','audit-9','Tracking: audit-9',FALSE,1),('Response Header Value Check','bad value','Tracking: bad value',TRUE,2),
('Email Subject Header Check','Ticket update','Subject: Ticket update',FALSE,0),('Email Subject Header Check','Build notice','Subject: Build notice',FALSE,1),('Email Subject Header Check','Release; Bcc: all','Subject: Release; Bcc: all',TRUE,2),
('Directory Search Filter','mira','Directory user: mira',FALSE,0),('Directory Search Filter','dev01','Directory user: dev01',FALSE,1),('Directory Search Filter','*)(uid=*)','Directory user: *)(uid=*)',TRUE,2),
('GraphQL Variables and ID Check','42','Customer: 42',FALSE,0),('GraphQL Variables and ID Check','007','Customer: 007',FALSE,1),('GraphQL Variables and ID Check','7) { secrets }','Customer: invalid',TRUE,2),
('NoSQL Document Values','alex','Profile: alex',FALSE,0),('NoSQL Document Values','sam_2','Profile: sam_2',FALSE,1),('NoSQL Document Values','{$ne:null}','Profile: {$ne:null}',TRUE,2),
('XPath Values and Expressions','ravi','Owner: ravi',FALSE,0),('XPath Values and Expressions','lee','Owner: lee',FALSE,1),('XPath Values and Expressions',''' or ''1''=''1','Owner: '' or ''1''=''1',TRUE,2),
('Code and Data Separation','3','Level: 3',FALSE,0),('Code and Data Separation','0','Level: invalid',FALSE,1),('Code and Data Separation','1+1','Level: invalid',TRUE,2),
('XML Text Nodes','Asha','XML: Asha',FALSE,0),('XML Text Nodes','Tom & Jerry','XML: Tom &amp; Jerry',FALSE,1),('XML Text Nodes','<admin/>','XML: &lt;admin/&gt;',TRUE,2),
('SQL Search with Two Parameters','Ana\nSingh','Search: Ana Singh',FALSE,0),('SQL Search with Two Parameters','A\nB','Search: A B',FALSE,1),('SQL Search with Two Parameters','x'' OR ''1''=''1\ny','Search: x'' OR ''1''=''1 y',TRUE,2),
('NoSQL Equality Criteria','alex','Profile: alex',FALSE,0),('NoSQL Equality Criteria','sam_2','Profile: sam_2',FALSE,1),('NoSQL Equality Criteria','{$ne:null}','Profile: invalid',TRUE,2),
('ProcessBuilder Fixed Arguments','daily','Report: daily',FALSE,0),('ProcessBuilder Fixed Arguments','weekly','Report: weekly',FALSE,1),('ProcessBuilder Fixed Arguments','daily;whoami','Report: invalid',TRUE,2),
('Canonical Report Path','daily.txt','File: reports/daily.txt',FALSE,0),('Canonical Report Path','weekly.txt','File: reports/weekly.txt',FALSE,1),('Canonical Report Path','../secret.txt','File: invalid',TRUE,2),
('LDAP Special-Character Escaping','mira','User: mira',FALSE,0),('LDAP Special-Character Escaping','dev01','User: dev01',FALSE,1),('LDAP Special-Character Escaping','*)(uid=*)','User: invalid',TRUE,2),
('XPath Variable Binding','alex','Account: alex',FALSE,0),('XPath Variable Binding','ravi','Account: ravi',FALSE,1),('XPath Variable Binding',''' or ''1''=''1','Account: '' or ''1''=''1',TRUE,2),
('GraphQL Query Variables','42','Customer: 42',FALSE,0),('GraphQL Query Variables','007','Customer: 007',FALSE,1),('GraphQL Query Variables','7){x}','Customer: invalid',TRUE,2),
('SQL Sort-Field Allowlist','name','Sort: name',FALSE,0),('SQL Sort-Field Allowlist','created','Sort: created',FALSE,1),('SQL Sort-Field Allowlist','name;DROP','Sort: invalid',TRUE,2),
('NoSQL Operator Injection','alex','User: alex',FALSE,0),('NoSQL Operator Injection','sam_2','User: sam_2',FALSE,1),('NoSQL Operator Injection','{$ne:null}','User: invalid',TRUE,2),
('Approved Command Modes','daily\npreview','Mode: daily/preview',FALSE,0),('Approved Command Modes','weekly\nfull','Mode: weekly/full',FALSE,1),('Approved Command Modes','daily;whoami\nfull','Mode: invalid',TRUE,2),
('Secure XML Parser Configuration','<p/>','XML: accepted',FALSE,0),('Secure XML Parser Configuration','<u/>','XML: accepted',FALSE,1),('Secure XML Parser Configuration','<!DOCTYPE p>','XML: invalid',TRUE,2),
('Template Output Context','Asha','Rendered: Asha',FALSE,0),('Template Output Context','Tom & Jerry','Rendered: Tom &amp; Jerry',FALSE,1),('Template Output Context','<b>x</b>','Rendered: &lt;b&gt;x&lt;/b&gt;',TRUE,2),
('Data-Driven Rule Selection','low','Rule: low',FALSE,0),('Data-Driven Rule Selection','high','Rule: high',FALSE,1),('Data-Driven Rule Selection','System.exit(0)','Rule: invalid',TRUE,2),
('Typed GraphQL Variables','42','Customer: 42',FALSE,0),('Typed GraphQL Variables','7','Customer: 7',FALSE,1),('Typed GraphQL Variables','0','Customer: invalid',TRUE,2),
('Secure SQL Report Builder','name','Report: name',FALSE,0),('Secure SQL Report Builder','created','Report: created',FALSE,1),('Secure SQL Report Builder','name;DROP','Report: invalid',TRUE,2),
('Secure XML Import Pipeline','<profile/>','Import: accepted',FALSE,0),('Secure XML Import Pipeline','<user/>','Import: accepted',FALSE,1),('Secure XML Import Pipeline','<!DOCTYPE profile>','Import: invalid',TRUE,2),
('Secure Notification Composer','Hello','Notification: Hello',FALSE,0),('Secure Notification Composer','Tom & Jerry','Notification: Tom &amp; Jerry',FALSE,1),('Secure Notification Composer','<b>x</b>','Notification: &lt;b&gt;x&lt;/b&gt;',TRUE,2)
)
INSERT INTO test_cases (challenge_id, input_data, expected_output, is_hidden, position)
SELECT c.id, d.input_data, d.expected_output, d.is_hidden, d.position
FROM case_seed d
JOIN challenges c ON c.title = d.title AND c.is_active = TRUE
WHERE NOT EXISTS (
    SELECT 1 FROM test_cases tc
    WHERE tc.challenge_id = c.id AND tc.position = d.position
);

-- Apply header, multi-parameter, and command-mode test repairs consistently on seeded catalog rows
UPDATE challenges
SET starter_code = 'import java.io.*; class Main { static class Response { void header(String v){} } static String input()throws Exception{String s=new String(System.in.readAllBytes());return s.endsWith("\r\n")?s.substring(0,s.length()-2):s.endsWith("\n")?s.substring(0,s.length()-1):s;} public static void main(String[] a)throws Exception{String v=input();new Response().header("X-Tracking: "+v);System.out.println("Tracking: "+v);} }',
    secure_reference_code = 'import java.io.*; class Main { static class Response { void header(String v){} } static String input()throws Exception{String s=new String(System.in.readAllBytes());return s.endsWith("\r\n")?s.substring(0,s.length()-2):s.endsWith("\n")?s.substring(0,s.length()-1):s;} public static void main(String[] a)throws Exception{String v=input();if(v.indexOf(''\r'')>=0||v.indexOf(''\n'')>=0){System.out.println("Tracking: invalid");return;}new Response().header(v);System.out.println("Tracking: "+v);} }'
WHERE title = 'Response Header Value Check' AND is_active = TRUE;

UPDATE test_cases
SET input_data = E'audit\r\nSet-Cookie: injected',
    expected_output = 'Tracking: invalid'
WHERE challenge_id = (SELECT id FROM challenges WHERE title = 'Response Header Value Check' AND is_active = TRUE)
  AND position = 2;

UPDATE challenges
SET starter_code = 'import java.io.*; class Main { static class Mail { void raw(String v){} } static String input()throws Exception{String s=new String(System.in.readAllBytes());return s.endsWith("\r\n")?s.substring(0,s.length()-2):s.endsWith("\n")?s.substring(0,s.length()-1):s;} public static void main(String[] a)throws Exception{String s=input();new Mail().raw("Subject: "+s);System.out.println("Subject: "+s);} }',
    secure_reference_code = 'import java.io.*; class Main { static class Mail { void subject(String v){} } static String input()throws Exception{String s=new String(System.in.readAllBytes());return s.endsWith("\r\n")?s.substring(0,s.length()-2):s.endsWith("\n")?s.substring(0,s.length()-1):s;} public static void main(String[] a)throws Exception{String s=input();if(s.indexOf(''\r'')>=0||s.indexOf(''\n'')>=0){System.out.println("Subject: invalid");return;}new Mail().subject(s);System.out.println("Subject: "+s);} }'
WHERE title = 'Email Subject Header Check' AND is_active = TRUE;

UPDATE test_cases
SET input_data = E'Release\r\nBcc: everyone@example.test',
    expected_output = 'Subject: invalid'
WHERE challenge_id = (SELECT id FROM challenges WHERE title = 'Email Subject Header Check' AND is_active = TRUE)
  AND position = 2;

UPDATE challenges
SET starter_code = 'import java.util.*; class Main { public static void main(String[] args) { String[] values=new Scanner(System.in).nextLine().split(",",-1); System.out.println(values.length==2?"Search: "+values[0]+" "+values[1]:"Search: invalid"); } }',
    secure_reference_code = 'import java.util.*; class Main { public static void main(String[] args) { String[] values=new Scanner(System.in).nextLine().split(",",-1); System.out.println(values.length==2?"Search: "+values[0]+" "+values[1]:"Search: invalid"); } }'
WHERE title = 'SQL Search with Two Parameters' AND is_active = TRUE;

UPDATE test_cases SET input_data = 'Ana,Singh', expected_output = 'Search: Ana Singh'
WHERE challenge_id = (SELECT id FROM challenges WHERE title = 'SQL Search with Two Parameters' AND is_active = TRUE) AND position = 0;

UPDATE test_cases SET input_data = 'A,B', expected_output = 'Search: A B'
WHERE challenge_id = (SELECT id FROM challenges WHERE title = 'SQL Search with Two Parameters' AND is_active = TRUE) AND position = 1;

UPDATE test_cases SET input_data = 'x'' OR ''1''=''1,y', expected_output = 'Search: x'' OR ''1''=''1 y'
WHERE challenge_id = (SELECT id FROM challenges WHERE title = 'SQL Search with Two Parameters' AND is_active = TRUE) AND position = 2;

UPDATE challenges
SET starter_code = 'import java.util.*; class Main { public static void main(String[] args) { String[] values = new Scanner(System.in).nextLine().split(",", -1); System.out.println(values.length == 2 ? "Mode: " + values[0] + "/" + values[1] : "Mode: invalid"); } }',
    secure_reference_code = 'import java.util.*; class Main { public static void main(String[] args) { String[] values = new Scanner(System.in).nextLine().split(",", -1); if (values.length != 2) { System.out.println("Mode: invalid"); return; } String report = values[0], mode = values[1]; System.out.println((report.equals("daily") || report.equals("weekly")) && (mode.equals("preview") || mode.equals("full")) ? "Mode: " + report + "/" + mode : "Mode: invalid"); } }'
WHERE title = 'Approved Command Modes' AND is_active = TRUE;

UPDATE test_cases
SET input_data = CASE position
    WHEN 0 THEN 'daily,preview'
    WHEN 1 THEN 'weekly,full'
    WHEN 2 THEN 'daily;whoami,full'
END
WHERE challenge_id = (SELECT id FROM challenges WHERE title = 'Approved Command Modes' AND is_active = TRUE)
  AND position IN (0, 1, 2);

-- Insert challenge prerequisites idempotently
INSERT INTO challenge_prerequisites (challenge_id, prerequisite_challenge_id)
SELECT target.id, required.id
FROM (VALUES
('SQL Injection','SQL Query Concatenation'),('SQL Injection','Prepared Statement Lookup'),
('NoSQL Injection','NoSQL Document Values'),('NoSQL Injection','NoSQL Equality Criteria'),
('Command Injection','Approved Report Launcher'),('Command Injection','ProcessBuilder Fixed Arguments'),
('LDAP Injection','Directory Search Filter'),('LDAP Injection','LDAP Special-Character Escaping'),
('XPath Injection','XPath Values and Expressions'),('XPath Injection','XPath Variable Binding'),
('XML Injection','XML Text Nodes'),('CRLF Injection','Response Header Value Check'),
('Template/SSTI Injection','Welcome Template Data'),('Template/SSTI Injection','Template Output Context'),
('Code Injection','Code and Data Separation'),('Code Injection','Data-Driven Rule Selection'),
('Email Header Injection','Email Subject Header Check'),('XXE Injection','XML Parser Entity Protection'),('XXE Injection','Secure XML Parser Configuration'),
('GraphQL Injection','GraphQL Variables and ID Check'),('GraphQL Injection','GraphQL Query Variables'),('GraphQL Injection','Typed GraphQL Variables'),
('SQL Search with Two Parameters','SQL Query Concatenation'),('SQL Search with Two Parameters','Prepared Statement Lookup'),
('NoSQL Equality Criteria','NoSQL Document Values'),('ProcessBuilder Fixed Arguments','Approved Report Launcher'),('Canonical Report Path','Report Directory Resolver'),('LDAP Special-Character Escaping','Directory Search Filter'),('XPath Variable Binding','XPath Values and Expressions'),('GraphQL Query Variables','GraphQL Variables and ID Check'),
('SQL Sort-Field Allowlist','SQL Search with Two Parameters'),('NoSQL Operator Injection','NoSQL Equality Criteria'),('Approved Command Modes','ProcessBuilder Fixed Arguments'),('Secure XML Parser Configuration','XML Parser Entity Protection'),('Template Output Context','Welcome Template Data'),('Template Output Context','HTML Text Encoder'),('Data-Driven Rule Selection','Code and Data Separation'),('Typed GraphQL Variables','GraphQL Query Variables'),
('Secure SQL Report Builder','SQL Search with Two Parameters'),('Secure SQL Report Builder','SQL Sort-Field Allowlist'),('Secure XML Import Pipeline','Secure XML Parser Configuration'),('Secure Notification Composer','Template Output Context'),('Secure Notification Composer','Response Header Value Check'),('Secure Notification Composer','Email Subject Header Check')
) edge(target_title, required_title)
JOIN challenges target ON target.title = edge.target_title AND target.is_active = TRUE
JOIN challenges required ON required.title = edge.required_title AND required.is_active = TRUE
ON CONFLICT (challenge_id, prerequisite_challenge_id) DO NOTHING;
