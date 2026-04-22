const buildPagination = (page, limit, totalItems) => {
  const totalPages = Math.max(Math.ceil(totalItems / limit), 1);

  return {
    currentPage: page,
    totalPages,
    totalPosts: totalItems,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
};

const normalizeTags = (tags = []) =>
  [...new Set(tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean))];

const buildSearchQuery = (search) => {
  if (!search) {
    return {};
  }

  const escapedSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(escapedSearch, "i");

  return {
    $or: [{ title: regex }, { tags: regex }],
  };
};

module.exports = {
  buildPagination,
  normalizeTags,
  buildSearchQuery,
};
