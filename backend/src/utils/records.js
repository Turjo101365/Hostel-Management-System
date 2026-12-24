const { asyncHandler } = require("./asyncHandler");
const { parsePositiveInt } = require("./values");

// The four routes every simple list on the staff dashboard needs.
//   ensure()       creates the table if it is missing
//   read(body)     checks the input: { message } when it is wrong, else { values }
//   check(values)  optional, asks the database (for example: does the room exist?)
const registerRecordRoutes = (router, path, { label, ensure, read, check, list, find, insert, update, remove }) => {
  const withTable = asyncHandler(async (req, res, next) => {
    await ensure();
    next();
  });

  const withRecord = asyncHandler(async (req, res, next) => {
    const id = parsePositiveInt(req.params.id);

    if (!id) {
      res.status(400).json({ message: `A valid ${label} ID is required.` });
      return;
    }

    if (!(await find(id))) {
      res.status(404).json({ message: `This ${label} was not found.` });
      return;
    }

    req.recordId = id;
    next();
  });

  const withValues = asyncHandler(async (req, res, next) => {
    const { values, message } = read(req.body || {});
    const problem = message || (await check?.(values));

    if (problem) {
      res.status(400).json({ message: problem });
      return;
    }

    req.values = values;
    next();
  });

  router.get(path, withTable, asyncHandler(async (req, res) => res.json(await list())));

  router.post(
    path,
    withTable,
    withValues,
    asyncHandler(async (req, res) => res.status(201).json(await find(await insert(req.values))))
  );

  router.put(
    `${path}/:id`,
    withTable,
    withRecord,
    withValues,
    asyncHandler(async (req, res) => {
      await update(req.recordId, req.values);
      res.json(await find(req.recordId));
    })
  );

  router.delete(
    `${path}/:id`,
    withTable,
    withRecord,
    asyncHandler(async (req, res) => {
      await remove(req.recordId);
      res.json({ message: `The ${label} was deleted.` });
    })
  );
};

module.exports = {
  registerRecordRoutes,
};
