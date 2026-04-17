export async function pickWeighted(items: any[]) {
    const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
    
    let randomWeight = Math.random() * totalWeight;

    for (const item of items) {
        if (randomWeight < item.weight) {
            return item;
        }
        randomWeight -= item.weight;
    }
    return items[0];
}