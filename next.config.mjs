/** @type {import('next').NextConfig} */
const nextConfig = {
    experimental: {
        useTypeScriptCli: false,
    },
    images: {
        remotePatterns:[
        {
            protocol: 'https',
            hostname: 'res.cloudinary.com',
            port: ''
        }    
    ]
    }

};

export default nextConfig;
