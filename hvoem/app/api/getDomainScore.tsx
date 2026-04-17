const weights = {
    "Wc": 1000,
    "Wb": 50,
    "Wf": 1
}

export default function getDomainScore(data: any, currentScore: number = 850) {
    if (!data) {
        console.error("Domain data was not given!");
        return -1;
    }
    
    if (data.length == 0) return -1;

    if (data["sent"] === 0) {
        return currentScore;
    }
    const domainCleanSends = data["sent"] - data["failed"] - data["bounced"] - data["complaints"];
    const domainRecoveryBonus = domainCleanSends * 0.1;
    const complaintRate = ((data["complaints"])/(data["sent"]))*100;
    const bounceRate = ((data["bounced"])/(data["sent"]))*100;
    const failedRate = ((data["failed"])/(data["sent"]))*100;

    let score = Math.min(1000, currentScore - ((complaintRate ** 1.8) * weights.Wc) - ((bounceRate ** 1.4) * weights.Wb) - ((failedRate) * weights.Wf) + domainRecoveryBonus);

    score = Math.max(0, score);

    console.log("This is in getDomainScore");
    console.log(score);

    return score;
}