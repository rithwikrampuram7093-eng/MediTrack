const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parsePagination = (query) => {
  const pageText = query.page === undefined ? '1' : String(query.page);
  const limitText = query.limit === undefined ? '10' : String(query.limit);

  if (!/^[1-9]\d*$/.test(pageText) || !/^[1-9]\d*$/.test(limitText)) {
    return null;
  }

  const page = Number(pageText);
  const limit = Number(limitText);
  const skip = (page - 1) * limit;
  if (
    !Number.isSafeInteger(page) ||
    !Number.isSafeInteger(limit) ||
    limit > 100 ||
    !Number.isSafeInteger(skip)
  ) {
    return null;
  }

  return { page, limit, skip };
};

module.exports = { escapeRegex, parsePagination };
