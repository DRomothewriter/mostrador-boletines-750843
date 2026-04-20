import dotenv from "dotenv";
dotenv.config();

import express from "express";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";

const app = express();

const awsConfig = {
    region: process.env.AWS_REGION,
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY || "",
        secretAccessKey: process.env.AWS_SECRET_KEY || "",
        sessionToken: process.env.AWS_SESSION_TOKEN || "",
    },
};

const dynamo = DynamoDBDocumentClient.from(new DynamoDBClient(awsConfig));

app.get("/boletines/:boletinID", async (req, res) => {
    const { boletinID } = req.params;
    const { correoElectronico } = req.query;

    if (!correoElectronico) {
        return res.status(400).json({ error: "Falta el parámetro correoElectronico" });
    }

    const result = await dynamo.send(new GetCommand({
        TableName: process.env.DYNAMO_TABLE || "boletines",
        Key: { id: boletinID },
    }));

    if (!result.Item) {
        return res.status(404).json({ error: "Boletín no encontrado" });
    }

    if (result.Item.email !== correoElectronico) {
        return res.status(403).json({ error: "Correo electrónico no autorizado" });
    }

    await dynamo.send(new UpdateCommand({
        TableName: process.env.DYNAMO_TABLE || "boletines",
        Key: { id: boletinID },
        UpdateExpression: "SET leido = :leido",
        ExpressionAttributeValues: { ":leido": true },
    }));

    return res.send(`
        <html>
            <body>
                <h1>Boletín</h1>
                <img src="${result.Item.imageUrl}" alt="Imagen del boletín" style="max-width:100%"/>
                <p><a href="${result.Item.imageUrl}">Ver archivo en S3</a></p>
            </body>
        </html>
    `);
});

console.log("Servicio mostrador listo");

app.listen(8081);
