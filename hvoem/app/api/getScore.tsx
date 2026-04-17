const weights = {
    "Wc": 800,
    "Wb": 20,
    "Wf": 2
}

export default function getScore(data: any, currentScore = 850) {
    if (!data) {
        console.error("Email data was not given!");
        return -1;
    }
    
    if (!data) return -1;

    if (data["sent"] === 0) {
        return currentScore;
    }

    const cleanSends = data["sent"] - data["failed"] - data["bounced"] - data["complaints"];
    const recoveryBonus = cleanSends * 0.5;
    const complaintRate = ((data["complaints"])/(data["sent"]))*100;
    const bounceRate = ((data["bounced"])/(data["sent"]))*100;
    const failedRate = ((data["failed"])/(data["sent"]))*100;

    let score = Math.min(1000, currentScore - ((complaintRate ** 1.5) * weights.Wc) - ((bounceRate ** 1.2) * weights.Wb) - ((failedRate) * weights.Wf) + recoveryBonus);

    score = Math.max(0, score);

    console.log("This is in getScore");
    console.log(score);

    return score;
}