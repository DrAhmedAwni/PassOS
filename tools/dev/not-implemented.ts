const command = process.argv[2] ?? 'unknown';

process.stderr.write(
  `${command} belongs to the Phase 2 persistence foundation and is not available in Phase 1.\n`,
);
process.exitCode = 2;
