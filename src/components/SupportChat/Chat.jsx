import style from "./Chat.module.css";
import { Input, Switch } from "@mui/material";
import SendIcon from "@mui/icons-material/Send";
import { useEffect, useRef, useState } from "react";

const Chat = (props) => {
  const [messageList, setMessageList] = useState([]);
  const [isAdminView, setIsAdminView] = useState(false);
  const bottomRef = useRef();
  const messageRef = useRef();

  useEffect(() => {
    props.socket.on("receive_message", (data) => {
      console.log("Recebi no front:", data); // Olhe o console do navegador (F12)!
      setMessageList((current) => [...current, data]);
    });
    return () => props.socket.off("receive_message");
  }, [props.socket]);

  const handleSubmit = () => {
    const text = messageRef.current.value;
    if (!text.trim()) return;

    const payload = {
      text: text,
      author: isAdminView ? "ADM" : "Usuário",
      sentAsAdmin: isAdminView,
    };

    props.socket.emit("message", payload);
    messageRef.current.value = "";
    messageRef.current.focus();
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messageList]);

  return (
    <div className={style.chat_container}>
      <div className={style.admin_toggle_area}>
        <span>USUÁRIO</span>
        <Switch
          size="small"
          checked={isAdminView}
          onChange={(e) => setIsAdminView(e.target.checked)}
        />
        <span>ADM</span>
      </div>

      <div className={style.chat_body}>
        {messageList.map((msg, index) => (
          <div
            key={index}
            className={`${style.message_container} ${msg.sentAsAdmin ? style.message_adm : style.message_user}`}
          >
            <span className={style.message_author}>{msg.author}</span>
            {/* Aqui garantimos que se msg.text falhar, tentamos ler a string msg */}
            <div>
              {msg.text || (typeof msg === "string" ? msg : "Erro ao ler msg")}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <div className={style.chat_footer}>
        <input
          ref={messageRef}
          className={style.custom_input}
          placeholder="Escreva algo..."
          onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
        />
        <SendIcon
          className={style.send_button}
          style={{ color: isAdminView ? "#200aad" : "#129d93" }}
          onClick={handleSubmit}
        />
      </div>
    </div>
  );
};

export default Chat;
