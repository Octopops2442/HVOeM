"use client";

import useSWR from 'swr'

interface DataItem {
    id: any;
    receiver_email: string;
    sender_email: string;
    outcome: string;
}

const fetcher = (url: string) => fetch(url).then((res) => {
    if (!res.ok) throw new Error('Failed to fetch data');
    return res.json();
});

export default function Home() {
    const { data, error, isLoading } = useSWR('/api/data', fetcher, { 
        refreshInterval: 1000 
    });

    if (error) return (
        <div className="flex flex-1 items-center justify-center text-red-500">
            No data yet...
        </div>
    );

    if (isLoading) return (
        <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 dark:bg-black">
            Loading...
        </div>
    );

    if (!data || data.length === 0) return <div>No items found.</div>;

    return (
        <div className="flex flex-col w-full min-h-screen bg-zinc-50 font-sans dark:bg-black">
            {/* Wrapper with a defined height or max-height for scrolling */}
            <div className="w-full overflow-auto max-h-screen">
                <table className="w-full">
                    <thead className="bg-gray-100 sticky top-0 z-10 shadow-sm dark:bg-zinc-900">
                        <tr>
                            <th className="px-4 py-2 font-medium text-gray-900 dark:text-gray-100 text-left">ID</th>
                            <th className="px-4 py-2 font-medium text-gray-900 dark:text-gray-100 text-left">Receiver Email</th>
                            <th className="px-4 py-2 font-medium text-gray-900 dark:text-gray-100 text-left">Sender Email</th>
                            <th className="px-4 py-2 font-medium text-gray-900 dark:text-gray-100 text-left">Outcome</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                        {data.map((item: DataItem) => (
                            <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors">
                                <td className="px-4 py-2 font-medium text-zinc-900 dark:text-white">{item.id}</td>
                                <td className="px-4 py-2 font-medium text-zinc-900 dark:text-white">{item.receiver_email}</td>
                                <td className="px-4 py-2 text-zinc-900 dark:text-white">{item.sender_email}</td>
                                <td className="px-4 py-2 font-bold" style={{ color: item.outcome === "success" ? '#008000' : (item.outcome === "complaint" ? '#ff0000' : (item.outcome === 'bounce' ? '#FF8C00' : '#FFFF00')) }}>
                                    {item.outcome}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}