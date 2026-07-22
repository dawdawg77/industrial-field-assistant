module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      [
        'module-resolver',
        {
          root: ['./'],
          extensions: [
            '.ios.ts',
            '.android.ts',
            '.ts',
            '.ios.tsx',
            '.android.tsx',
            '.tsx',
            '.jsx',
            '.js',
            '.json',
          ],
          alias: {
            '@app': './src/app',
            '@domain': './src/domain',
            '@data': './src/data',
            '@features': './src/features',
            '@components': './src/components',
            '@hooks': './src/hooks',
            '@lib': './src/lib',
            '@types': './src/types',
          },
        },
      ],
    ],
  };
};
