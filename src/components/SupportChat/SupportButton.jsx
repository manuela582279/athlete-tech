import {useContext, useEffect, useState} from 'react';
import io from "socket.io-client";
import {useAuth} from '../../context/AuthContext';
import Chat from './Chat';
import styles from './SupportButton.module.css';
import ChatIcon from "@mui/icons-material/Chat";
import CloseIcon from "@mui/icons-material/Close";

const SupportButton = () => {
    const [isOpen, setIsOpen] = useState(false)
    const [socket, setSocket] = useState(null)

    //para usar os dados do user
    const {user} = useAuth()

    // URL configurável via Vite env var VITE_SUPPORT_SOCKET_URL
    const SOCKET_URL = import.meta.env.VITE_SUPPORT_SOCKET_URL || null

    // Cria conexão apenas quando o widget abre e existe SOCKET_URL
    useEffect(() => {
      if (isOpen && !socket && SOCKET_URL) {
        const s = io.connect(SOCKET_URL)
        setSocket(s)
      }
    }, [isOpen, socket, SOCKET_URL])

    useEffect(() => {
      if (user && socket) {
        const userName = user.name || user.email || "Usuário Logado";
        socket.emit("set_username", userName);
        console.log(`Conectado ${userName}`)
      }
    }, [user, socket]);

    // Cleanup on unmount
    useEffect(() => {
      return () => {
        if (socket) socket.disconnect()
      }
    }, [socket])

  return (
    <div className={styles.widget_container}>
      {isOpen && (
        <div className={styles.chat_wrapper}>
            {socket ? (
              <Chat socket={socket} />
            ) : (
              <div style={{padding:20}}>
                <p>Chat de suporte indisponível localmente.</p>
                <p style={{fontSize:12,color:'#666'}}>Defina a variável de ambiente <strong>VITE_SUPPORT_SOCKET_URL</strong> para habilitar (ex: http://localhost:3001).</p>
              </div>
            )}
        </div>
      )}

{/* meio q um interruptor */}
      <button className={styles.float_button}  onClick={() => setIsOpen(!isOpen)}> 
 {isOpen ? <CloseIcon /> : <ChatIcon /> }     
      </button>
    </div> 
  )
}

export default SupportButton
