import semver from 'semver';

const legacyRuntime = ['uitheme-web', 'uitheme-vue'];

const dependencyFields = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
] as const;

export type PackageManifest = Partial<
  Record<(typeof dependencyFields)[number], Record<string, string>>
>;

const dependencyBlocks = (manifest: PackageManifest) =>
  dependencyFields.flatMap((field) => {
    const block = manifest[field];

    return block ? [block] : [];
  });

// the app declares @ui-theme/web 1.x. from 2.0, the name is a new package.
export function declaresLegacyWeb(manifest: PackageManifest): boolean {
  return dependencyBlocks(manifest).some((block) => {
    const range = block['@ui-theme/web'];

    return (
      !!range &&
      !!semver.validRange(range) &&
      semver.lt(semver.minVersion(range) ?? '0.0.0', '2.0.0')
    );
  });
}

/** The packages of an old UI-Theme runtime that the app declares. */
export function legacyRuntimePackages(manifest: PackageManifest): string[] {
  const names = [
    ...legacyRuntime,
    ...(declaresLegacyWeb(manifest) ? ['@ui-theme/web'] : []),
  ];

  return names.filter((name) =>
    dependencyBlocks(manifest).some((block) => name in block)
  );
}

/** True when another dependency block than `field` declares `name`. */
export const declaredElsewhere = (
  manifest: PackageManifest,
  field: string,
  name: string
) =>
  dependencyFields.some(
    (other) => other !== field && manifest[other]?.[name] !== undefined
  );
