const express = require("express");

const path = require("path");

console.log("Directorul fisierului (__dirname):", __dirname);
console.log("Calea fisierului (__filename):", __filename);
console.log("Directorul curent de lucru (process.cwd()):", process.cwd());
console.log("Sunt __dirname si process.cwd() identice?", __dirname === process.cwd());

const app = express();

const fs = require("fs");

let obGlobal = {
    obErori: null
};

function initErori() {
    const continutFisier = fs.readFileSync(
        path.join(__dirname, "erori.json"),
        "utf8"
    );


    const dateErori = JSON.parse(continutFisier);
    const caleAbsolutaBaza = path.join(__dirname, dateErori.cale_baza);

    dateErori.cale_baza = caleAbsolutaBaza;

    dateErori.eroare_default.imagine = path.join(
        caleAbsolutaBaza,
        dateErori.eroare_default.imagine
    );

    dateErori.info_erori.forEach((eroare) => {
        eroare.imagine = path.join(caleAbsolutaBaza, eroare.imagine);
    });

    obGlobal.obErori = dateErori;
}

initErori();


app.set("view engine", "ejs");
app.use("/resurse", express.static(path.join(__dirname, "resurse")));


app.get(["/", "/index", "/home"], (req, res) => {
    res.render("pagini/index");
});


app.get("/*", (req, res) => {
    const numePagina = req.params[0];

    res.render(`pagini/${numePagina}`, function(eroare, rezultatRandare) {

        if (eroare) {

            if (eroare.message.startsWith("Failed to lookup view")) {
                res.status(404).send("Pagina solicitata nu exista.");
            }
            else {
                console.error(eroare);
                res.status(500).send("A aparut o eroare la generarea paginii.");
            }

        }
        else {
            res.send(rezultatRandare);
        }

    });
});

const PORT = 8080;

app.listen(PORT, () => {
    console.log(`Functioneaza`);
});

