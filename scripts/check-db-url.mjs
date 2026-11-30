const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Missing DATABASE_URL");
  process.exit(1);
}

const parsed = new URL(url);
console.log("protocol=" + parsed.protocol);
console.log("host=" + parsed.hostname);
console.log("port=" + parsed.port);
console.log("user=" + decodeURIComponent(parsed.username));
console.log("db=" + parsed.pathname);
console.log("passLen=" + decodeURIComponent(parsed.password).length);
console.log("passEncoded=" + /%/.test(parsed.password));
