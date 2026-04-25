module.exports = {
    apps: [
        {
            name: "GlamSync",
            cwd: "/var/prodcode/glamsync.app/frontend",
            script: "node_modules/next/dist/bin/next",
            args: "start -p 3100",
            env: {
                NODE_ENV: "production",
                PORT: 3100,
            },
        },
    ],
};
