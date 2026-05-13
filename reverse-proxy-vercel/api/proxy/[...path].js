const fetch = require('node-fetch');

module.exports = async (req, res) => {
  // Gérer les requêtes OPTIONS (CORS)
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  // Extraire l'URL cible
  let targetUrl = req.query.path ? req.query.path.join('/') : '';

  // Ajouter les paramètres de requête
  const queryString = Object.keys(req.query)
    .filter(key => key !== 'path')
    .map(key => `${key}=${encodeURIComponent(req.query[key])}`)
    .join('&');
  
  if (queryString) targetUrl += '?' + queryString;

  // Vérifier qu'une URL a été fournie
  if (!targetUrl) {
    res.status(400).json({ error: 'No target URL provided' });
    return;
  }

  // Ajouter https:// par défaut
  if (!targetUrl.startsWith('http')) {
    targetUrl = 'https://' + targetUrl;
  }

  try {
    // Nettoyer les headers
    const headers = { ...req.headers };
    delete headers.host;
    delete headers['content-length'];
    delete headers['accept-encoding'];

    // Ajouter un User-Agent si absent
    if (!headers['user-agent']) {
      headers['user-agent'] = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';
    }

    // Récupérer le body pour POST
    let body = null;
    if (req.method === 'POST' || req.method === 'PUT') {
      body = await new Promise((resolve) => {
        let data = '';
        req.on('data', chunk => { data += chunk; });
        req.on('end', () => resolve(data || null));
      });
    }

    // Faire la requête
    const response = await fetch(targetUrl, {
      method: req.method,
      headers: headers,
      body: body,
      timeout: 55000
    });

    // Copier le status
    res.status(response.status);

    // Copier les headers
    response.headers.forEach((value, key) => {
      if (!['content-encoding', 'transfer-encoding'].includes(key.toLowerCase())) {
        res.setHeader(key, value);
      }
    });

    // Envoyer la réponse
    const data = await response.text();
    res.send(data);

  } catch (error) {
    console.error('Proxy error:', error);
    res.status(500).json({ 
      error: 'Proxy request failed',
      message: error.message,
      url: targetUrl
    });
  }
};

module.exports.config = {
  api: {
    bodyParser: false,
  },
};