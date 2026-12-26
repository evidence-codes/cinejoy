module.exports = {
  preset: 'jest-expo/ios',
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/$1' },
  testPathIgnorePatterns: ['/node_modules/', '/ios/'],
};
