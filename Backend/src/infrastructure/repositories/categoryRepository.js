"use strict";

const prisma = require("../database/prismaClient");

function categoryView(category) {
  if (!category) return null;
  const { _count, ...rest } = category;
  return { ...rest, postCount: _count?.posts ?? 0 };
}

async function findAll() {
  const rows = await prisma.category.findMany({
    orderBy: { id: "asc" },
    include: { _count: { select: { posts: true } } },
  });
  return rows.map(categoryView);
}

async function findById(id) {
  const row = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { posts: true } } },
  });
  return categoryView(row);
}

module.exports = { findAll, findById };
