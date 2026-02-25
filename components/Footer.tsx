import React from 'react';

const FooterLink: React.FC<{ href: string; children: React.ReactNode }> = ({ href, children }) => (
  <a href={href} className="text-sm text-gray-400 hover:text-red-500 transition-colors">
    {children}
  </a>
);

const Footer: React.FC = () => {
  return (
    <footer className="bg-gray-900 border-t border-gray-800 mt-12">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
          <div className="flex space-x-6">
            <FooterLink href="#">Terms of Service</FooterLink>
            <FooterLink href="#">Privacy Policy</FooterLink>
            <FooterLink href="#">Contact Us</FooterLink>
            <FooterLink href="#">Help Center</FooterLink>
          </div>
          <div className="text-2xl font-black text-white tracking-tighter hover:text-red-500 transition-all">
            FLIX<span className="text-red-600">MIX</span>
          </div>
        </div>
        <div className="mt-8 border-t border-gray-800 pt-8 text-center text-gray-500 text-sm">
          <p>&copy; {new Date().getFullYear()} FlixMix Project. All rights reserved.</p>
          <p className="mt-2 text-gray-600 font-medium">Professional Streaming CMS & UI Dashboard.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
