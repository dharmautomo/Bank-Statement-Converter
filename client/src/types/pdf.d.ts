declare module 'pdfjs-dist/build/pdf' {
  export * from 'pdfjs-dist';
  export const GlobalWorkerOptions: {
    workerSrc: string;
  };
}