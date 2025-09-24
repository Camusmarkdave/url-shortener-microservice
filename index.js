const express = require('express');
const bodyParser = require('body-parser');
const dns = require('dns');
const { URL } = require('url');

const app = express();
const port = process.env.PORT || 3000;

app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());
app.use(express.static('public'));
app.use(require('cors')());

// simple in-memory store
const store = {};     // short -> original_url
let nextShort = 1;

function isValidProtocol(urlString) {
  try {
    const u = new URL(urlString);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch (err) {
    return false;
  }
}

app.post('/api/shorturl', (req, res) => {
  const inputUrl = req.body.url || req.body.original_url;
  if (!inputUrl || !isValidProtocol(inputUrl)) return res.json({ error: 'invalid url' });

  let hostname;
  try {
    hostname = new URL(inputUrl).hostname;
  } catch (err) {
    return res.json({ error: 'invalid url' });
  }

  dns.lookup(hostname, (err) => {
    if (err) return res.json({ error: 'invalid url' });

    // check if already exists
    for (const [k, v] of Object.entries(store)) {
      if (v === inputUrl) return res.json({ original_url: v, short_url: Number(k) });
    }

    const short = nextShort++;
    store[short] = inputUrl;
    res.json({ original_url: inputUrl, short_url: short });
  });
});

app.get('/api/shorturl/:short', (req, res) => {
  const short = Number(req.params.short);
  if (!store[short]) return res.json({ error: 'No short URL found for the given input' });
  res.redirect(store[short]);
});

app.listen(port, () => console.log(`Listening on port ${port}`));
