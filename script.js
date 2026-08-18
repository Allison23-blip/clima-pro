function obterIconeClima(codigoWMO) {
    if (codigoWMO === 0) return "☀️ Céu limpo";
    if (codigoWMO >= 1 && codigoWMO <= 3) return "⛅ Parcialmente nublado";
    if (codigoWMO >= 45 && codigoWMO <= 48) return "🌫️ Névoa / Neblina";
    if (codigoWMO >= 51 && codigoWMO <= 67) return "🌧️ Chuva";
    if (codigoWMO >= 71 && codigoWMO <= 77) return "❄️ Neve";
    if (codigoWMO >= 95 && codigoWMO <= 99) return "⚡ Tempestade";
    return "☁️ Nublado";
}

function buscarClimaPorNome(nomeCidadeBusca) {
    const cidade = nomeCidadeBusca || document.getElementById("cidadeInput").value;
    const divResultado = document.getElementById("resultado");
    
    if (cidade.trim() === "") {
        divResultado.style.display = "block";
        divResultado.innerHTML = "Por favor, digite o nome de uma cidade!";
        return;
    }

    document.getElementById("cidadeInput").value = "";
    divResultado.style.display = "block";
    divResultado.innerHTML = `Buscando informações para <strong>${cidade}</strong>...`;

    const urlGeocode = `https://geocoding-api.open-meteo.com/v1/search?name=${cidade}&count=1&language=pt&format=json`;

    fetch(urlGeocode)
        .then(resposta => resposta.json())
        .then(dados => {
            if (dados.results && dados.results.length > 0) {
                const latitude = dados.results[0].latitude;
                const longitude = dados.results[0].longitude;
                const nomeCidade = dados.results[0].name;
                const pais = dados.results[0].country || "";

                salvarHistorico(nomeCidade);

                const urlClima = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;

                fetch(urlClima)
                    .then(resposta => resposta.json())
                    .then(dadosClima => {
                        const atual = dadosClima.current;
                        const unidades = dadosClima.current_units;
                        const condicaoVisual = obterIconeClima(atual.weather_code);

                        let html = `
                            <h2>📍 ${nomeCidade}, ${pais}</h2>
                            <p style="font-size: 20px; font-weight: bold; margin-bottom: 10px;">${condicaoVisual} - ${atual.temperature_2m}${unidades.temperature_2m}</p>
                            <p><strong>Sensação Térmica:</strong> ${atual.apparent_temperature}${unidades.apparent_temperature}</p>
                            <p><strong>Umidade do Air:</strong> ${atual.relative_humidity_2m}${unidades.relative_humidity_2m}</p>
                            <p><strong>Velocidade do Vento:</strong> ${atual.wind_speed_10m} ${unidades.wind_speed_10m}</p>
                            <hr style="margin: 12px 0; border: 0; border-top: 1px solid #ddd;">
                            <h3>📅 Próximos Dias:</h3>
                            <ul>
                        `;

                        const dias = dadosClima.daily.time;
                        const maxs = dadosClima.daily.temperature_2m_max;
                        const mins = dadosClima.daily.temperature_2m_min;

                        for (let i = 1; i <= 3; i++) {
                            if (dias[i]) {
                                html += `<li><strong>${dias[i]}:</strong> Máx: ${maxs[i]}°C | Mín: ${mins[i]}°C</li>`;
                            }
                        }

                        html += `</ul>`;
                        divResultado.innerHTML = html;
                    });

            } else {
                divResultado.innerHTML = "Cidade não encontrada. Tente novamente!";
            }
        })
        .catch(erro => {
            divResultado.innerHTML = "Ocorreu um erro de conexão ao buscar os dados.";
            console.error(erro);
        });
}

function salvarHistorico(cidade) {
    let historico = JSON.parse(localStorage.getItem("historicoCidades")) || [];
    if (!historico.includes(cidade)) {
        historico.unshift(cidade);
        if (historico.length > 3) historico.pop();
        localStorage.setItem("historicoCidades", JSON.stringify(historico));
    }
    atualizarHistoricoNaTela();
}

function atualizarHistoricoNaTela() {
    let historico = JSON.parse(localStorage.getItem("historicoCidades")) || [];
    let container = document.getElementById("historicoContainer");
    container.innerHTML = "";
    
    if (historico.length > 0) {
        container.innerHTML = "<small>Buscas recentes:</small><br>";
        historico.forEach(cidade => {
            let btn = document.createElement("button");
            btn.innerText = cidade;
            btn.className = "historico-btn";
            btn.onclick = () => buscarClimaPorNome(cidade);
            container.appendChild(btn);
        });
    }
}

document.getElementById("botaoBuscar").addEventListener("click", () => buscarClimaPorNome());
document.getElementById("cidadeInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") buscarClimaPorNome();
});

window.onload = atualizarHistoricoNaTela;