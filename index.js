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

function afisareEroare(res, identificator, titlu, text, imagine) {

    let eroareSelectata;

    if (identificator !== undefined && identificator !== null) {
        eroareSelectata = obGlobal.obErori.info_erori.find(
            (eroare) => eroare.identificator === identificator
        );
    }


    if (!eroareSelectata) {
        eroareSelectata = obGlobal.obErori.eroare_default;
    }

    const imagineURL = imagine !== undefined
        ? imagine
        : "/" + path.relative(__dirname, eroareSelectata.imagine)
            .split(path.sep)
            .join("/");

    let codStatus = 200;

    if (identificator !== undefined &&
        identificator !== null &&
        obGlobal.obErori.info_erori.includes(eroareSelectata) &&
        eroareSelectata.status === true) {

        codStatus = identificator;
    }

    res.status(codStatus).render("pagini/eroare", {
        titlu: titlu !== undefined ? titlu : eroareSelectata.titlu,
        text: text !== undefined ? text : eroareSelectata.text,
        imagine: imagineURL
    });
}

initErori();


app.set("view engine", "ejs");

app.use((req, res, next) => {

    const extensieFisier = path.extname(req.path).toLowerCase();

    if (extensieFisier === ".ejs") {
        return afisareEroare(res, 400);
    }

    next();
});
app.use("/resurse", (req, res, next) => {

    const caleResurse = path.join(__dirname, "resurse");

    const caleSolicitata = path.resolve(caleResurse, "." + req.path);

    const esteInResurse =
        caleSolicitata === caleResurse ||
        caleSolicitata.startsWith(caleResurse + path.sep);

    if (!esteInResurse) {
        return next();
    }

    fs.stat(caleSolicitata, (eroare, dateFisier) => {

        if (!eroare && dateFisier.isDirectory()) {
            return afisareEroare(res, 403);
        }

        next();
    });
});
app.use("/resurse", express.static(path.join(__dirname, "resurse")));


app.get(["/", "/index", "/home"], (req, res) => {
    res.render("pagini/index", {
        ipUtilizator: req.ip.replace(/^::ffff:/, "")
    });
});

app.get("/favicon.ico", (req, res) => {
    res.sendFile(path.join(__dirname, "resurse", "ico", "favicon.ico"));
});

app.get("/*", (req, res) => {
    const numePagina = req.params[0];
    res.render(`pagini/${numePagina}`, function(eroare, rezultatRandare) {
        if (eroare) {
            if (eroare.message.startsWith("Failed to lookup view")) {
                afisareEroare(res, 404);
            }
            else {
                console.error(eroare);
                afisareEroare(res);
            }
        }
        else {
            res.send(rezultatRandare);
        }

    });
});

const PORT = 8080;

const vect_foldere = ["temp", "logs", "backup", "fisiere_uploadate"];

for (const numeFolder of vect_foldere) {
    const caleFolder = path.join(__dirname, numeFolder);
    if (!fs.existsSync(caleFolder)) {
        fs.mkdirSync(caleFolder);
        console.log(`Folder creat: ${numeFolder}`);
    }
    else {
        console.log(`Folderul exista deja: ${numeFolder}`);
    }
}

app.listen(PORT, () => {
    console.log(`Functioneaza`);
});

