"use client";

import { Suspense } from "react";
import FormCard from "@/components/FormCard";
import { useSearchParams } from "next/navigation";

function FormContent() {
    const searchParams = useSearchParams();
    const headersSerializedData = searchParams.get('headers');
    const headers = headersSerializedData 
        ? JSON.parse(decodeURIComponent(headersSerializedData)) 
        : [];

    return (
        <main className="flex flex-1 w-full max-w-3xl flex-col items-center justify-between py-32 px-16 bg-white dark:bg-black sm:items-start">
            <form className="mb-4 max-w-xl mx-auto p-6 bg-black border border-gray-200 rounded-lg shadow-md">
                <ul className="info">
                    <li className="infoHeader" key="Info">Available JSON Keys</li>
                    {headers.map((key: any) => (
                        <li key={key}>{key}</li>
                    ))}
                </ul>
            </form>
            <FormCard />
        </main>
    );
}

export default function Home() {
    return (
        <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
            <Suspense fallback={<div className="p-20">Loading Form...</div>}>
                <FormContent />
            </Suspense>
        </div>
    );
}
// "use client";

// import FormCard from "@/components/FormCard";
// import { useSearchParams } from "next/navigation";

// export default function Home() {
//     const searchParams = useSearchParams();
//     const headersSerializedData: any = searchParams.get('headers');
//     const headers = JSON.parse(decodeURIComponent(headersSerializedData));

//     return (
//         <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
//         <main className="flex flex-1 w-full max-w-3xl flex-col items-center justify-between py-32 px-16 bg-white dark:bg-black sm:items-start">
//             <form className="mb-4 max-w-xl mx-auto p-6 bg-black border border-gray-200 rounded-lg shadow-md">
//                 <ul className="info">
//                     <li className="infoHeader" key="Info">Available JSON Keys</li>
//                     {headers.map((key: any) => (
//                         <li key={key}>{key}</li>
//                     ))}
//                 </ul>
//             </form>
//             <FormCard></FormCard>
//         </main>
//         </div>
//     );
// }