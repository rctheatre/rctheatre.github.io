// Conservative cleanup: keep an image whenever any site text mentions its name.
async function findImageReferences(root, imagePath) {
  const basename = imagePath.split('/').pop();
  const matches = [];
  async function walk(dir, prefix) {
    for await (const [name, handle] of dir.entries()) {
      if (name.startsWith('.') || name === 'node_modules') continue;
      const path = prefix ? prefix + '/' + name : name;
      if (handle.kind === 'directory') { await walk(handle, path); continue; }
      if (!/\.(?:html?|css|js|json|md|txt|svg|xml|ya?ml|webmanifest|ts|tsx|jsx|scss)$/i.test(name)) continue;
      const text = await (await handle.getFile()).text();
      let decoded = text;
      try { decoded = decodeURIComponent(text); } catch (_) {}
      if (text.includes(basename) || decoded.includes(basename)) matches.push(path);
    }
  }
  await walk(root, '');
  return matches;
}
async function cleanupFiles(root, pagePaths, imagePaths) {
  const result = [];
  for (const path of [...new Set(pagePaths)]) {
    const name = path.slice('links/'.length);
    if (!/^links\/[a-z0-9]+(?:-[a-z0-9]+)*\.html$/.test(path)) continue;
    const dir = await root.getDirectoryHandle('links');
    try { await dir.getFileHandle(name); } catch (error) { if (error.name === 'NotFoundError') continue; throw error; }
    if (confirm('Delete this old production page?\n\n' + path)) {
      await dir.removeEntry(name); result.push('Deleted ' + path);
    }
  }
  for (const path of [...new Set(imagePaths)]) {
    if (!/^images\/(shows|previous-shows)\/[a-zA-Z0-9 _.-]+\.(?:png|jpe?g|webp|avif)$/i.test(path)) continue;
    const parts = path.split('/');
    const dir = await (await root.getDirectoryHandle('images')).getDirectoryHandle(parts[1]);
    try { await dir.getFileHandle(parts[2]); } catch (error) { if (error.name === 'NotFoundError') continue; throw error; }
    const references = await findImageReferences(root, path);
    if (references.length) { result.push('Kept ' + path + ' (referenced by ' + references.join(', ') + ')'); continue; }
    if (confirm('Delete this unused poster?\n\n' + path)) {
      await dir.removeEntry(parts[2]); result.push('Deleted ' + path);
    }
  }
  return result;
}
