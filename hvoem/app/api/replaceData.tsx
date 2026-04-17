export default function replaceData(str: string, data: any) {
    const result = str.replace(/{{(.*?)}}/g, (match, key) => {
        return data[key] || match;
    });
    return result;
}