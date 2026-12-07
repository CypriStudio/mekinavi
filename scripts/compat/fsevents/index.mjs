/** 任意のネイティブ監視を無効にし、呼び出し元のNode.js監視へ切り替える。 */
throw Object.assign(new Error('Use the Node.js file watcher.'), { code: 'MODULE_NOT_FOUND' });
