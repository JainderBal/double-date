-- CreateTable
CREATE TABLE "asks" (
    "id" TEXT NOT NULL,
    "askerId" TEXT NOT NULL,
    "momId" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "asks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ask_questions" (
    "id" TEXT NOT NULL,
    "askId" TEXT NOT NULL,
    "momId" TEXT NOT NULL,
    "kidId" TEXT NOT NULL,
    "answer" TEXT,
    "detail" TEXT NOT NULL DEFAULT '',
    "answeredAt" TIMESTAMP(3),
    "seenAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ask_questions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "asks_askerId_createdAt_idx" ON "asks"("askerId", "createdAt");

-- CreateIndex
CREATE INDEX "ask_questions_kidId_answeredAt_idx" ON "ask_questions"("kidId", "answeredAt");

-- CreateIndex
CREATE INDEX "ask_questions_momId_answeredAt_idx" ON "ask_questions"("momId", "answeredAt");

-- CreateIndex
CREATE UNIQUE INDEX "ask_questions_askId_momId_key" ON "ask_questions"("askId", "momId");

-- AddForeignKey
ALTER TABLE "asks" ADD CONSTRAINT "asks_askerId_fkey" FOREIGN KEY ("askerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asks" ADD CONSTRAINT "asks_momId_fkey" FOREIGN KEY ("momId") REFERENCES "moms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ask_questions" ADD CONSTRAINT "ask_questions_askId_fkey" FOREIGN KEY ("askId") REFERENCES "asks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ask_questions" ADD CONSTRAINT "ask_questions_momId_fkey" FOREIGN KEY ("momId") REFERENCES "moms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ask_questions" ADD CONSTRAINT "ask_questions_kidId_fkey" FOREIGN KEY ("kidId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
